// src/lib/forty-two/types.ts

/**
 * Returned by GET /campus/:id/users
 */
export interface FortyTwoCampusUser {
  id:               number;
  login:            string;
  displayname:      string; // API field — NOT display_name
  kind:             "student" | "staff" | "admin";
  wallet:           number;
  correction_point: number;
  pool_month:       string | null;
  pool_year:        string | null;
  location:         string | null;
  "active?":        boolean;
  "alumni?":        boolean;
  "staff?":         boolean;
  image: {
    link: string | null;
    versions: {
      large:  string | null;
      medium: string | null;
      small:  string | null;
      micro:  string | null;
    };
  };
  cursus_users?: Array<{
    level?:         number;
    cursus_id?:     number;
    cursus?:        { id: number };
    blackholed_at?: string | null; // ISO date string, only present for cursus_id=21
    begin_at?:      string | null;
  }>;
}

/**
 * Returned by GET /campus/:id/locations?filter[active]=true
 */
export interface FortyTwoLocation {
  id:       number;
  host:     string;
  begin_at: string;
  end_at:   string | null;
  user: {
    id:       number;
    login:    string;
    location: string | null;
  };
}

/**
 * Used internally by getStudentLogtime calculation
 */
export interface Location {
  id:       number;
  begin_at: string;
  end_at:   string | null;
  host:     string;
}

/**
 * Returned by GET /users/:id/projects_users
 */
export interface FortyTwoProjectUser {
  id:           number;
  occurrence:   number;
  final_mark:   number | null;
  status:       string;
  "validated?": boolean | null;
  project: {
    id:   number;
    name: string;
    slug: string;
  };
}

/**
 * Returned by GET /scale_teams
 */
export interface FortyTwoScaleTeam {
  id:         number;
  scale_id:   number;
  team_id:    number;
  begin_at:   string;
  final_mark: number | null;
  comment?:   string | null;
  feedback?:  string | null;
  flag: {
    id:       number;
    name:     string;
    positive: boolean;
  } | null;
  corrector: {
    id:    number;
    login: string;
  };
  correcteds: Array<{
    id:    number;
    login: string;
  }>;
  // Team object containing project information
  team?: {
    id: number;
    name?: string;
    project_id?: number;
    project_gitlab_path?: string;
    project?: {
      id: number;
      name: string;
      slug: string;
    };
    final_mark?: number | null;
    status?: string;
    users?: Array<{
      id: number;
      login: string;
      leader?: boolean;
    }>;
  };
  // Evaluatee's feedback about the evaluator, with star rating
  feedbacks?: Array<{
    id:      number;
    rating:  number;   // 1–5
    comment: string;
    user: { id: number; login: string };
  }>;
}

/**
 * Returned by GET /coalitions or /users/:id/coalitions
 */
export interface FortyTwoCoalition {
  id:         number;
  name:       string;
  slug:       string;
  color?:     string;
  score:      number;
  image_url?: string;
}