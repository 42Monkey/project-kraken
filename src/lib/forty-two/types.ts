export interface FortyTwoUser {
  id: number;
  login: string;
  display_name: string;
  image: { link: string | null };
  level?: number;
  correction_point?: number;
  location: string | null;
}

export interface FortyTwoUserWithGroups extends FortyTwoUser {
  groups: Array<{ id: number; name: string }>;
}

export interface Location {
  id: number;
  begin_at: string;
  end_at: string | null;
  host: string;
}