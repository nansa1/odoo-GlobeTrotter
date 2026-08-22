import { api } from "./client";
import type { TokenResponse, User } from "../types";

export interface RegisterPayload {
  username: string;
  password: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  city?: string;
  country?: string;
  additional_info?: string;
}

export const login = (username: string, password: string) =>
  api.post<TokenResponse>("/api/auth/login", { username, password }).then((r) => r.data);

export const register = (data: RegisterPayload) =>
  api.post<TokenResponse>("/api/auth/register", data).then((r) => r.data);

export const fetchMe = () => api.get<User>("/api/auth/me").then((r) => r.data);

export const logout = () => api.post("/api/auth/logout");

export const changePassword = (current_password: string, new_password: string) =>
  api.post("/api/auth/change-password", { current_password, new_password });
