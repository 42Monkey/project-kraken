// import { FortyTwoUserWithGroups, Location } from "./types";

// const API_BASE = "https://api.intra.42.fr/v2";

// // Lazy getters — read env vars at call time, not at module load time.
// // This ensures Docker env vars are available when the functions run.
// const getCampusId  = () => parseInt(process.env.CAMPUS_ID  ?? "33", 10);
// const getPoolMonth = () => process.env.POOL_MONTH ?? "january";
// const getPoolYear  = () => process.env.POOL_YEAR  ?? "2026";
// const getSyncMode  = () => process.env.SYNC_MODE  ?? "piscine";

// class FortyTwoClient {
//   // Token cache — reused across all requests to avoid hammering the OAuth endpoint.
//   private accessToken: string | null = null;
//   private tokenExpiry: number = 0;

//   /**
//    * Returns a valid OAuth token.
//    * Reuses the cached token if it's still valid (with a 60s safety buffer).
//    * Otherwise fetches a fresh one using client credentials.
//    */
//   private async getValidToken(): Promise<string> {
//     if (this.accessToken && Date.now() < this.tokenExpiry - 60000) {
//       return this.accessToken;
//     }
//     const res = await fetch("https://api.intra.42.fr/oauth/token", {
//       method: "POST",
//       headers: { "Content-Type": "application/x-www-form-urlencoded" },
//       body: new URLSearchParams({
//         grant_type:    "client_credentials",
//         client_id:     process.env.FORTY_TWO_CLIENT_ID!,
//         client_secret: process.env.FORTY_TWO_CLIENT_SECRET!,
//       }),
//     });
//     if (!res.ok) throw new Error("[42 API] OAuth Failure");
//     const data = await res.json();
//     this.accessToken = data.access_token;
//     this.tokenExpiry = Date.now() + data.expires_in * 1000;
//     return this.accessToken!;
//   }

//   /**
//    * Central request handler for all 42 API calls.
//    * Automatically:
//    *   - Attaches the Bearer token
//    *   - Aborts after 15s (timeout)
//    *   - Retries after waiting if rate-limited (429)
//    */
//   private async request(endpoint: string, options: RequestInit = {}): Promise<any> {
//     const token = await this.getValidToken();
//     const controller = new AbortController();
//     const timeout = setTimeout(() => controller.abort(), 15000);
//     try {
//       const response = await fetch(`${API_BASE}${endpoint}`, {
//         ...options,
//         signal: controller.signal,
//         headers: { ...options.headers, Authorization: `Bearer ${token}` },
//       });
//       if (response.status === 429) {
//         const retryAfter = parseInt(response.headers.get("Retry-After") || "1");
//         await new Promise((r) => setTimeout(r, retryAfter * 1000));
//         return this.request(endpoint, options);
//       }
//       if (!response.ok) throw new Error(`[42 API] ${response.status}`);
//       return response.json();
//     } finally {
//       clearTimeout(timeout);
//     }
//   }

//   /**
//    * Fetches users to sync based on SYNC_MODE env var.
//    *
//    * SYNC_MODE=cadets  → fetches all active cadets via cursus 21 (paginated)
//    *                     level comes from cu.level (the cursus_user level)
//    *
//    * SYNC_MODE=piscine → fetches pisciners filtered by POOL_MONTH + POOL_YEAR
//    *                     level comes from user object or cursus_users
//    */
//   getUsersToSync = async (): Promise<FortyTwoUserWithGroups[]> => {
//     const mode = getSyncMode();

//     if (mode === "cadets") {
//       const results: any[] = [];
//       let page = 1;

//       // Paginate through all cadets for this campus
//       while (true) {
//         const data = await this.request(
//           `/cursus/21/cursus_users?filter[campus_id]=${getCampusId()}&page[size]=100&page[number]=${page}`
//         );
//         if (!data || data.length === 0) break;
//         results.push(...data);
//         if (data.length < 100) break;
//         page++;
//       }

//       return results
//         // Skip staff accounts and inactive students
//         .filter((cu: any) => !cu.user?.["staff?"] && cu.user?.["active?"])
//         .map((cu: any) => ({
//           // Spread user fields first, then override with correct values
//           ...cu.user,
//           display_name: cu.user.displayname,
//           // IMPORTANT: cu.level is the cadet cursus level (e.g. 8.32)
//           // cu.user.level does NOT exist — level lives on the cursus_user object
//           level: cu.level ?? 0,
//           groups: [],
//         }));
//     }

//     // Piscine mode: single page, filtered by pool month/year
//     return this.request(
//       `/campus/${getCampusId()}/users?filter[pool_month]=${getPoolMonth()}&filter[pool_year]=${getPoolYear()}&page[size]=140&page[number]=1`
//     );
//   };

//   /**
//    * Fetches all active login sessions on campus.
//    * Used to determine who is currently online.
//    */
//   getLocations = (page = 1) =>
//     this.request(
//       `/campus/${getCampusId()}/locations?filter[active]=true&page[size]=100&page[number]=${page}`
//     );

//   /**
//    * Fetches all projects for a given student.
//    * Returns up to 100 project_user records.
//    */
//   getStudentProjects = (userId: number) =>
//     this.request(`/users/${userId}/projects_users?page[size]=100`);

//   /**
//    * Calculates total time on campus over the past 7 days (in seconds).
//    * Sums up all location sessions (begin_at → end_at).
//    * If a session has no end_at, the student is still logged in → use now.
//    */
//   async getStudentLogtime(userId: number): Promise<number> {
//     const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
//     const now = new Date().toISOString();
//     const locations: Location[] = await this.request(
//       `/users/${userId}/locations?range[begin_at]=${oneWeekAgo},${now}`
//     );
//     const totalMs = locations.reduce((acc, loc) => {
//       const start = new Date(loc.begin_at).getTime();
//       const end   = loc.end_at ? new Date(loc.end_at).getTime() : Date.now();
//       return acc + (end - start);
//     }, 0);
//     return Math.floor(totalMs / 1000);
//   }
// }

// // Single shared instance — token cache is reused across the whole app.
// export const ftClient = new FortyTwoClient();

import { FortyTwoUserWithGroups, Location } from "./types";

const API_BASE = "https://api.intra.42.fr/v2";

// Lazy getters — read at call time so Docker env vars are always available.
const campusId  = () => parseInt(process.env.CAMPUS_ID  ?? "33", 10);
const poolMonth = () => process.env.POOL_MONTH ?? "january";
const poolYear  = () => process.env.POOL_YEAR  ?? "2026";
const syncMode  = () => process.env.SYNC_MODE  ?? "piscine";

class FortyTwoClient {
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  // ─── Auth ──────────────────────────────────────────────────────────────────

  private async getValidToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry - 60_000) {
      return this.accessToken;
    }
    const res = await fetch("https://api.intra.42.fr/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type:    "client_credentials",
        client_id:     process.env.FORTY_TWO_CLIENT_ID!,
        client_secret: process.env.FORTY_TWO_CLIENT_SECRET!,
      }),
    });
    if (!res.ok) throw new Error("[42 API] OAuth Failure");
    const data = await res.json();
    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + data.expires_in * 1000;
    return this.accessToken!;
  }

  // ─── Core Request ──────────────────────────────────────────────────────────

  /**
   * Public GET wrapper for all 42 API calls.
   * Handles auth, 15s timeout, and automatic 429 retry.
   */
  async get(endpoint: string): Promise<any> {
    const token      = await this.getValidToken();
    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        signal:  controller.signal,
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 429) {
        const wait = parseInt(res.headers.get("Retry-After") ?? "1");
        await new Promise((r) => setTimeout(r, wait * 1000));
        return this.get(endpoint);
      }
      if (!res.ok) throw new Error(`[42 API] ${res.status}`);
      return res.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  // ─── Domain Methods ────────────────────────────────────────────────────────

  /**
   * Fetches users to sync.
   * cadets  → all active students in cursus 21, paginated
   * piscine → filtered by pool_month + pool_year, single page
   */
  async getUsersToSync(): Promise<FortyTwoUserWithGroups[]> {
    if (syncMode() === "cadets") {
      const results: any[] = [];
      let page = 1;
      while (true) {
        const data = await this.get(
          `/cursus/21/cursus_users?filter[campus_id]=${campusId()}&page[size]=100&page[number]=${page}`
        );
        if (!data?.length) break;
        results.push(...data);
        if (data.length < 100) break;
        page++;
      }
      return results
        .filter((cu) => !cu.user?.["staff?"] && cu.user?.["active?"])
        .map((cu) => ({
          ...cu.user,
          display_name: cu.user.displayname,
          // cu.level is the cursus level (e.g. 8.32) — not on cu.user
          level: cu.level ?? 0,
          groups: [],
        }));
    }

    return this.get(
      `/campus/${campusId()}/users?filter[pool_month]=${poolMonth()}&filter[pool_year]=${poolYear()}&page[size]=140&page[number]=1`
    );
  }

  /** All currently active sessions on campus. */
  getLocations(page = 1) {
    return this.get(`/campus/${campusId()}/locations?filter[active]=true&page[size]=100&page[number]=${page}`);
  }

  /** All project records for a student. */
  getStudentProjects(userId: number) {
    return this.get(`/users/${userId}/projects_users?page[size]=100`);
  }

  /** Total seconds on campus in the past 7 days. */
  async getStudentLogtime(userId: number): Promise<number> {
    const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const to   = new Date().toISOString();
    const locs: Location[] = await this.get(`/users/${userId}/locations?range[begin_at]=${from},${to}`);
    return Math.floor(
      locs.reduce((acc, loc) => {
        const start = new Date(loc.begin_at).getTime();
        const end   = loc.end_at ? new Date(loc.end_at).getTime() : Date.now();
        return acc + (end - start);
      }, 0) / 1000
    );
  }
}

export const ftClient = new FortyTwoClient();