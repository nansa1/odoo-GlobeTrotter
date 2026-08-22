import { api } from "./client";
import type { User } from "../types";

export const listUsers = () => api.get<User[]>("/api/users").then((r) => r.data);

export const createUser = (data: { username: string; email: string; password: string; role_ids: number[] }) =>
  api.post<User>("/api/users", data).then((r) => r.data);

export const updateUser = (
  id: number,
  data: Partial<{ email: string; is_active: boolean; role_ids: number[] }>
) => api.patch<User>(`/api/users/${id}`, data).then((r) => r.data);

export const deleteUser = (id: number) => api.delete(`/api/users/${id}`);

export const adminResetPassword = (id: number, new_password: string) =>
  api.post(`/api/users/${id}/reset-password`, { new_password });

export const updateMyProfile = (data: Partial<{
  first_name: string; last_name: string; phone: string; city: string; country: string; additional_info: string;
}>) => api.patch<User>("/api/users/me", data).then((r) => r.data);

export const uploadMyPhoto = (file: File) => {
  const form = new FormData();
  form.append("file", file);
  return api.post<User>("/api/users/me/photo", form, {
    headers: { "Content-Type": "multipart/form-data" },
  }).then((r) => r.data);
};