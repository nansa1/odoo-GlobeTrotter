import { api } from "./client";
import type { Trip } from "../types";

export interface DraftActivity {
  name: string;
  category: string;
  cost: number;
  day_number: number;
}

export interface DraftStop {
  city: string;
  country?: string | null;
  start_date: string;
  end_date: string;
  activities: DraftActivity[];
}

export interface AiPlanDraft {
  trip_name: string;
  description?: string | null;
  start_date: string;
  end_date: string;
  stops: DraftStop[];
  warning?: string | null;
}

export const generateAiPlan = (data: {
  destination_hint: string;
  start_date: string;
  end_date: string;
  budget_hint?: string;
  travelers?: number;
}) => api.post<AiPlanDraft>("/api/trips/ai-plan", data).then((r) => r.data);

// Draft is user-edited client-side before this is called -- `warning` is
// stripped since the backend's confirm schema doesn't accept it.
export const confirmAiPlan = (draft: AiPlanDraft) => {
  const { warning: _warning, ...payload } = draft;
  return api.post<Trip>("/api/trips/ai-plan/confirm", payload).then((r) => r.data);
};