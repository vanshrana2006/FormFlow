import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const frontendDir = process.cwd();
const rootDir = path.resolve(frontendDir, "..");
const backendDir = path.join(rootDir, "backend");
const pythonBin = path.join(backendDir, ".venv", "Scripts", "python.exe");
const realDb = path.join(backendDir, "formflow.db");
const tempDb = path.join(os.tmpdir(), `formflow_e2e_${Date.now()}.db`);

const BACKEND_PORT = 8019;
const FRONTEND_PORT = 3019;

async function waitForUrl(url, timeoutMs = 40_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  fs.copyFileSync(realDb, tempDb);
  const dbUri = `sqlite:///${tempDb.replace(/\\/g, "/")}`;

  const uviEnv = {
    ...process.env,
    DATABASE_URL: dbUri,
    CORS_ORIGINS: JSON.stringify([
      `http://127.0.0.1:${FRONTEND_PORT}`,
      `http://localhost:${FRONTEND_PORT}`,
    ]),
  };

  const uvi = spawn(
    pythonBin,
    ["-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", String(BACKEND_PORT)],
    { cwd: backendDir, env: uviEnv, stdio: "ignore" }
  );

  const nextBin = path.join(frontendDir, "node_modules", "next", "dist", "bin", "next");
  const nextEnv = {
    ...process.env,
    NEXT_PUBLIC_API_URL: `http://127.0.0.1:${BACKEND_PORT}/api`,
  };
  const nextProc = spawn(
    process.execPath,
    [nextBin, "dev", "--turbopack", "-H", "127.0.0.1", "-p", String(FRONTEND_PORT)],
    { cwd: frontendDir, env: nextEnv, stdio: "ignore" }
  );

  let exitCode = 1;
  try {
    await waitForUrl(`http://127.0.0.1:${BACKEND_PORT}/health`, 30_000);
    await waitForUrl(`http://127.0.0.1:${FRONTEND_PORT}/login`, 45_000);

    const pwBin = path.join(frontendDir, "node_modules", "@playwright", "test", "cli.js");
    exitCode = await new Promise((resolve) => {
      const child = spawn(
        process.execPath,
        [pwBin, "test", ...process.argv.slice(2)],
        {
          cwd: frontendDir,
          stdio: "inherit",
          env: {
            ...process.env,
            E2E_BASE_URL: `http://127.0.0.1:${FRONTEND_PORT}`,
            E2E_API_URL: `http://127.0.0.1:${BACKEND_PORT}/api`,
          },
        }
      );
      child.on("exit", (code) => resolve(code ?? 1));
    });
  } finally {
    try {
      nextProc.kill();
    } catch {}
    try {
      uvi.kill();
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
    try {
      if (fs.existsSync(tempDb)) fs.unlinkSync(tempDb);
    } catch {}
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
