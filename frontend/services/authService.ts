import { apiClient, setLoggingOut, setStoredAccessToken } from "@/lib/api";

export interface AuthSession {
  user_id: string;
  email: string;
  name: string;
  workspace_id: string;
  workspace_name: string;
  role: "owner" | "admin" | "editor" | "viewer" | string;
  access_token?: string | null;
}

export interface ForgotPasswordResponse {
  sent: boolean;
  delivery_mode: "smtp" | "dev_preview" | "none" | string;
  expires_in_seconds: number;
  message: string;
  dev_otp?: string | null;
}

export const authService = {
  async login(email: string, password: string): Promise<AuthSession> {
    setLoggingOut(false);
    const res = await apiClient.post<AuthSession>("/auth/login", {
      email,
      password,
    });
    if (res.data.access_token) {
      setStoredAccessToken(res.data.access_token);
    }
    return res.data;
  },

  async register(payload: {
    email: string;
    name: string;
    password: string;
    workspace_name?: string;
  }): Promise<AuthSession> {
    setLoggingOut(false);
    const res = await apiClient.post<AuthSession>("/auth/register", payload);
    if (res.data.access_token) {
      setStoredAccessToken(res.data.access_token);
    }
    return res.data;
  },

  async forgotPassword(email: string): Promise<ForgotPasswordResponse> {
    const res = await apiClient.post<ForgotPasswordResponse>(
      "/auth/forgot-password",
      { email }
    );
    return res.data;
  },

  async verifyOtp(
    email: string,
    otp: string
  ): Promise<{ valid: boolean; message: string }> {
    const res = await apiClient.post<{ valid: boolean; message: string }>(
      "/auth/verify-otp",
      { email, otp }
    );
    return res.data;
  },

  async resetPassword(payload: {
    email: string;
    otp: string;
    new_password: string;
  }): Promise<AuthSession> {
    setLoggingOut(false);
    const res = await apiClient.post<AuthSession>(
      "/auth/reset-password",
      payload
    );
    if (res.data.access_token) {
      setStoredAccessToken(res.data.access_token);
    }
    return res.data;
  },

  async updateProfile(name: string): Promise<AuthSession> {
    const res = await apiClient.patch<AuthSession>("/auth/profile", { name });
    return res.data;
  },

  async changePassword(
    current_password: string,
    new_password: string
  ): Promise<void> {
    await apiClient.post("/auth/change-password", {
      current_password,
      new_password,
    });
  },

  async logout(): Promise<void> {
    setLoggingOut(true);
    try {
      await apiClient.post("/auth/logout");
    } finally {
      setStoredAccessToken(null);
    }
  },

  async me(): Promise<AuthSession> {
    const res = await apiClient.get<AuthSession>("/auth/me");
    return res.data;
  },
};
