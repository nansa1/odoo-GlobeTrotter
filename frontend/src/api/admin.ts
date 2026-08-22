import { api } from "./client";
import type { AdminOverview, PopularCity, PopularActivityCategory, AdminTrends } from "../types";

export const getAdminOverview = () => api.get<AdminOverview>("/api/admin/overview").then((r) => r.data);

export const getPopularCities = () =>
  api.get<PopularCity[]>("/api/admin/popular-cities").then((r) => r.data);

export const getPopularActivities = () =>
  api.get<PopularActivityCategory[]>("/api/admin/popular-activities").then((r) => r.data);

export const getAdminTrends = () => api.get<AdminTrends>("/api/admin/trends").then((r) => r.data);