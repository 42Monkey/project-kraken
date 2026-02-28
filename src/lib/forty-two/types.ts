export interface FortyTwoUser {
  id: number;
  login: string;
  display_name: string;
  level?: number;
  image: {
    link: string | null;
    versions: {
      large: string | null;
      medium: string | null;
      small: string | null;
      micro: string | null;
    };
  };
  cursus_users?: Array<{
    level?: number;
    cursus_id?: number;
  }>;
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

export interface FortyTwoProjectUser {
  id: number;
  occurrence: number;
  final_mark: number | null;
  status: string;
  "validated?": boolean | null;
  project: {
    id: number;
    name: string;
    slug: string;
  };
}