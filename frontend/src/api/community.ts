import { api } from "./client";
import type { CommunityPost, CommunitySortBy } from "../types";

export const listCommunityPosts = (params: {
  search?: string;
  category?: string;
  city?: string;
  sort_by?: CommunitySortBy;
}) => api.get<CommunityPost[]>("/api/community", { params }).then((r) => r.data);

export const getCommunityPost = (id: number) =>
  api.get<CommunityPost>(`/api/community/${id}`).then((r) => r.data);

export const createCommunityPost = (data: {
  title: string;
  body: string;
  city?: string;
  country?: string;
  category?: string;
  cover_photo?: string;
  trip_id?: number;
}) => api.post<CommunityPost>("/api/community", data).then((r) => r.data);

export const updateCommunityPost = (
  id: number,
  data: Partial<{
    title: string;
    body: string;
    city: string;
    country: string;
    category: string;
    cover_photo: string;
  }>
) => api.patch<CommunityPost>(`/api/community/${id}`, data).then((r) => r.data);

export const deleteCommunityPost = (id: number) => api.delete(`/api/community/${id}`);

export const toggleCommunityLike = (id: number) =>
  api.post<{ liked: boolean; likes_count: number }>(`/api/community/${id}/like`).then((r) => r.data);