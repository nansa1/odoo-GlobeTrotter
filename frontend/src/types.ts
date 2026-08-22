export interface Permission {
  id: number;
  code: string;
  description?: string | null;
}

export interface Role {
  id: number;
  name: string;
  description?: string | null;
  is_system: boolean;
  permissions: Permission[];
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  phone?: string | null;
  city?: string | null;
  country?: string | null;
  additional_info?: string | null;
  photo_url?: string | null;
  is_active: boolean;
  must_reset_password: boolean;
  created_at?: string | null;
  roles: Role[];
  permissions: string[];
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Activity {
  id: number;
  stop_id: number;
  name: string;
  category?: string | null;
  cost: string;        // Decimal comes back as a string from the API
  day_number: number;
  notes?: string | null;
}

export interface Stop {
  id: number;
  trip_id: number;
  city: string;
  country?: string | null;
  start_date: string;  // ISO date, e.g. "2026-09-01"
  end_date: string;
  order_index: number;
  activities: Activity[];
}

export type TripStatus = "upcoming" | "ongoing" | "completed";

export interface Trip {
  id: number;
  user_id: number;
  name: string;
  description?: string | null;
  start_date: string;
  end_date: string;
  cover_photo?: string | null;
  status: TripStatus;
  is_public: boolean;
  share_token?: string | null;
  stops: Stop[];
}

/** What a non-owner sees at /share/:token -- same shape minus ownership fields. */
export interface PublicTrip {
  id: number;
  name: string;
  description?: string | null;
  start_date: string;
  end_date: string;
  cover_photo?: string | null;
  status: TripStatus;
  stops: Stop[];
}

export interface ShareStatus {
  is_public: boolean;
  share_token: string | null;
  share_path: string | null;
}

export interface TripSummary {
  id: number;
  name: string;
  description?: string | null;
  start_date: string;
  end_date: string;
  cover_photo?: string | null;
  status: TripStatus;
  stop_count: number;
}

export interface BudgetSummary {
  trip_id: number;
  total_cost: string;
  num_days: number;
  avg_cost_per_day: string;
  by_category: { category: string; total: string }[];
  by_stop: { stop_id: number; city: string; total: string }[];
}

export interface CatalogActivity {
  id: number;
  city_id: number;
  name: string;
  category: string;
  typical_cost: string;
  description?: string | null;
}

export interface CatalogCity {
  id: number;
  name: string;
  country: string;
  region?: string | null;
  cost_index?: string | null;
  popularity: number;
  image_url?: string | null;
}

// --- Community tab (Screen 10) -------------------------------------------

export type CommunityCategory = "story" | "tip" | "review" | "photo";

export interface PostAuthor {
  id: number;
  username: string;
  first_name?: string | null;
  last_name?: string | null;
  photo_url?: string | null;
}

export interface CommunityPost {
  id: number;
  title: string;
  body: string;
  city?: string | null;
  country?: string | null;
  category: CommunityCategory | string;
  cover_photo?: string | null;
  trip_id?: number | null;
  likes_count: number;
  liked_by_me: boolean;
  created_at: string;
  author: PostAuthor;
}

export type CommunitySortBy = "newest" | "oldest" | "popular";

// --- Admin Panel (Screen 12) ----------------------------------------------

export interface AdminOverview {
  total_users: number;
  total_trips: number;
  total_community_posts: number;
  trips_upcoming: number;
  trips_ongoing: number;
  trips_completed: number;
  new_users_last_30_days: number;
}

export interface PopularCity {
  city: string;
  country?: string | null;
  trip_count: number;
}

export interface PopularActivityCategory {
  category: string;
  count: number;
  total_cost: number;
}

export interface MonthlyCount {
  month: string;
  count: number;
}

export interface AdminTrends {
  new_users_by_month: MonthlyCount[];
  new_trips_by_month: MonthlyCount[];
}