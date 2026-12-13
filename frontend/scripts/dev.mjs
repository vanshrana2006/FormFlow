import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const frontendDir = process.cwd();
const lockDir = path.join(frontendDir, "node_modules", ".cache");
const lockPath = path.join(lockDir, "formflow-dev.lock");
const nextBin = path.join(frontendDir, "node_modules", "next", "dist", "bin", "next");

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

fs.mkdirSync(lockDir, { recursive: true });

if (fs.existsSync(lockPath)) {
  try {
    const raw = fs.readFileSync(lockPath, "utf8");
    const info = JSON.parse(raw);
    if (isProcessAlive(info?.pid)) {
      console.error(
        `[FormFlow] Another Next.js dev server is already running (PID ${info.pid}).\n` +
          `Stop the existing dev server before starting a new one to prevent .next-dev manifest corruption.`
      );
      process.exit(1);
    }
  } catch {
    // Stale or unreadable lock file; safe to replace
  }
}

const extraArgs = process.argv.slice(2);
const useWebpack = extraArgs.includes("--webpack");
const filteredArgs = extraArgs.filter((a) => a !== "--webpack");
const nextArgs = [
  nextBin,
  "dev",
  ...(useWebpack ? [] : ["--turbopack"]),
  ...filteredArgs,
];

const child = spawn(process.execPath, nextArgs, {
  cwd: frontendDir,
  stdio: "inherit",
  env: process.env,
});

fs.writeFileSync(
  lockPath,
  JSON.stringify({ pid: child.pid, startedAt: new Date().toISOString() })
);

function cleanup() {
  try {
    if (fs.existsSync(lockPath)) {
      const info = JSON.parse(fs.readFileSync(lockPath, "utf8"));
      if (info?.pid === child.pid) {
        fs.unlinkSync(lockPath);
      }
    }
  } catch {
    // ignore cleanup errors
  }
}

process.on("SIGINT", () => {
  child.kill("SIGINT");
});
process.on("SIGTERM", () => {
  child.kill("SIGTERM");
});
process.on("exit", () => {
  cleanup();
});

child.on("exit", (code, signal) => {
  cleanup();
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
