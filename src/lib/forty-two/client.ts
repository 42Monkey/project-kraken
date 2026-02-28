import { FortyTwoUserWithGroups, Location } from "./types";

const CAMPUS_ID = parseInt(process.env.CAMPUS_ID ?? "33", 10);
const POOL_MONTH = process.env.POOL_MONTH ?? "january";
const POOL_YEAR = process.env.POOL_YEAR ?? "2026";
const SYNC_MODE = process.env.SYNC_MODE ?? "piscine";
const API_BASE = "https://api.intra.42.fr/v2";

class FortyTwoClient {
  // We store the token and its expiry time so we don't fetch a new one on every request.
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  /**
   * Returns a valid OAuth token for authenticating with the 42 API.
   * If we already have a token that isn't expiring soon (within 60s), we reuse it.
   * Otherwise, we request a fresh one using our app's Client ID and Secret.
   */
  private async getValidToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry - 60000) {
      return this.accessToken;
    }
    const res = await fetch("https://api.intra.42.fr/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: process.env.FORTY_TWO_CLIENT_ID!,
        client_secret: process.env.FORTY_TWO_CLIENT_SECRET!,
      }),
    });
    if (!res.ok) throw new Error("[42 API] OAuth Failure");
    const data = await res.json();
    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + data.expires_in * 1000;
    return this.accessToken!;
  }

  /**
   * The single entry point for all 42 API calls.
   * Handles three things automatically so we don't repeat ourselves:
   * 1. Attaches the auth token to every request.
   * 2. Cancels the request if it takes longer than 15 seconds (timeout).
   * 3. If the API says we're rate-limited (429), it waits and retries automatically.
   */
  private async request(endpoint: string, options: RequestInit = {}): Promise<any> {
    const token = await this.getValidToken();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: { ...options.headers, Authorization: `Bearer ${token}` },
      });
      if (response.status === 429) {
        const retryAfter = parseInt(response.headers.get("Retry-After") || "1");
        await new Promise((res) => setTimeout(res, retryAfter * 1000));
        return this.request(endpoint, options);
      }
      if (!response.ok) throw new Error(`[42 API] ${response.status}`);
      return response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Fetches the list of students to sync based on the current SYNC_MODE.
   * If 'piscine', it filters by POOL_MONTH and POOL_YEAR.
   * If 'cadets', it fetches students registered in the Cadet Cursus (ID 21) for the campus.
   */
  getUsersToSync = async (): Promise<FortyTwoUserWithGroups[]> => {
  const mode = process.env.SYNC_MODE ?? "piscine";
  
  if (mode === "cadets") {
    const results: any[] = [];
    let page = 1;
    while (true) {
      const data = await this.request(
        `/cursus/21/cursus_users?filter[campus_id]=${process.env.CAMPUS_ID ?? "33"}&page[size]=100&page[number]=${page}`
      );
    if (!data || data.length === 0) break;
    results.push(...data);
    if (data.length < 100) break;
    page++;
  }
  return results
    .filter((cu: any) => !cu.user?.["staff?"] && cu.user?.["active?"])
    .map((cu: any) => ({
      ...cu.user,
      display_name: cu.user.displayname,
      level: cu.level,
      groups: [],
    }));
}

  // piscine mode
  return this.request(
    `/campus/${process.env.CAMPUS_ID ?? "33"}/users?filter[pool_month]=${process.env.POOL_MONTH ?? "january"}&filter[pool_year]=${process.env.POOL_YEAR ?? "2026"}&page[size]=140&page[number]=1`
  );
};

  /**
   * Fetches all students currently logged into a computer on campus.
   * The `filter[active]=true` means we only get active (open) sessions.
   */
  getLocations = (page = 1) =>
    this.request(
      `/campus/${CAMPUS_ID}/locations?filter[active]=true&page[size]=100&page[number]=${page}`
    );

  getStudentProjects = (userId: number) =>
    this.request(`/users/${userId}/projects_users?page[size]=100`);

  /**
   * Calculates how many seconds a student has spent on campus over the past 7 days.
   * We fetch their location history (login/logout events) and sum up the durations.
   * If a session has no end time, it means they're still logged in — so we use now as the end.
   * Returns a number in seconds, stored as an Int in Postgres.
   */
  async getStudentLogtime(userId: number): Promise<number> {
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const now = new Date().toISOString();
    const locations: Location[] = await this.request(
      `/users/${userId}/locations?range[begin_at]=${oneWeekAgo},${now}`
    );
    const totalMs = locations.reduce((acc, loc) => {
      const start = new Date(loc.begin_at).getTime();
      const end = loc.end_at ? new Date(loc.end_at).getTime() : Date.now();
      return acc + (end - start);
    }, 0);
    return Math.floor(totalMs / 1000);
  }
}

// Export a single shared instance so the token cache is reused across the whole app.
export const ftClient = new FortyTwoClient();

