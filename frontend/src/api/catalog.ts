import { api } from "./client";
import type { CatalogCity, CatalogActivity } from "../types";

export const searchCities = (params: { search?: string; region?: string }) =>
  api.get<CatalogCity[]>("/api/catalog/cities", { params }).then((r) => r.data);

export const getCityActivities = (cityId: number, category?: string) =>
  api.get<CatalogActivity[]>(`/api/catalog/cities/${cityId}/activities`, { params: { category } }).then((r) => r.data);

export const getCity = (cityId: number) =>
  api.get<CatalogCity & { activities: CatalogActivity[] }>(`/api/catalog/cities/${cityId}`).then((r) => r.data);