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
