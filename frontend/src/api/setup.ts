import { api } from "./client";
import type { TokenResponse } from "../types";

export const getSetupStatus = () =>
  api.get<{ is_completed: boolean }>("/api/setup/status").then((r) => r.data);

export const initializeSetup = (username: string, email: string, password: string) =>
  api
    .post<TokenResponse>("/api/setup/initialize", { username, email, password })
    .then((r) => r.data);
