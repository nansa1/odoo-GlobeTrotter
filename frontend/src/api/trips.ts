import { api } from "./client";
import type { Trip, TripSummary, Stop, Activity, BudgetSummary, ShareStatus } from "../types";

export const listTrips = () => api.get<TripSummary[]>("/api/trips").then((r) => r.data);

export const getTrip = (id: number) => api.get<Trip>(`/api/trips/${id}`).then((r) => r.data);

export const createTrip = (data: {
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  cover_photo?: string;
}) => api.post<Trip>("/api/trips", data).then((r) => r.data);

export const updateTrip = (id: number, data: Partial<{
  name: string; description: string; start_date: string; end_date: string; cover_photo: string;
}>) => api.patch<Trip>(`/api/trips/${id}`, data).then((r) => r.data);

export const deleteTrip = (id: number) => api.delete(`/api/trips/${id}`);

export const addStop = (tripId: number, data: {
  city: string; country?: string; start_date: string; end_date: string; order_index?: number;
}) => api.post<Stop>(`/api/trips/${tripId}/stops`, data).then((r) => r.data);

export const updateStop = (stopId: number, data: Partial<{
  city: string; country: string; start_date: string; end_date: string; order_index: number;
}>) => api.patch<Stop>(`/api/stops/${stopId}`, data).then((r) => r.data);

export const deleteStop = (stopId: number) => api.delete(`/api/stops/${stopId}`);

export const reorderStops = (tripId: number, stopIds: number[]) =>
  api.patch<Stop[]>(`/api/trips/${tripId}/stops/reorder`, { stop_ids: stopIds }).then((r) => r.data);

export const addActivity = (stopId: number, data: {
  name: string; category?: string; cost?: number; day_number?: number; notes?: string;
}) => api.post<Activity>(`/api/stops/${stopId}/activities`, data).then((r) => r.data);

export const updateActivity = (activityId: number, data: Partial<{
  name: string; category: string; cost: number; day_number: number; notes: string;
}>) => api.patch<Activity>(`/api/activities/${activityId}`, data).then((r) => r.data);

export const deleteActivity = (activityId: number) => api.delete(`/api/activities/${activityId}`);

export const getBudgetSummary = (tripId: number) =>
  api.get<BudgetSummary>(`/api/trips/${tripId}/budget-summary`).then((r) => r.data);

// --- sharing (owner side) ---------------------------------------------

export const getShareStatus = (tripId: number) =>
  api.get<ShareStatus>(`/api/trips/${tripId}/share`).then((r) => r.data);

export const enableShare = (tripId: number) =>
  api.post<ShareStatus>(`/api/trips/${tripId}/share`).then((r) => r.data);

export const disableShare = (tripId: number) =>
  api.delete<ShareStatus>(`/api/trips/${tripId}/share`).then((r) => r.data);