import { api } from "./client";
import type { Role, Permission } from "../types";

export const listRoles = () => api.get<Role[]>("/api/roles").then((r) => r.data);

export const listPermissions = () => api.get<Permission[]>("/api/roles/permissions").then((r) => r.data);

export const createRole = (data: { name: string; description?: string; permission_codes: string[] }) =>
  api.post<Role>("/api/roles", data).then((r) => r.data);

export const updateRole = (
  id: number,
  data: Partial<{ name: string; description: string; permission_codes: string[] }>
) => api.patch<Role>(`/api/roles/${id}`, data).then((r) => r.data);

export const deleteRole = (id: number) => api.delete(`/api/roles/${id}`);
