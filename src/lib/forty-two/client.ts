import {
  FortyTwoCampusUser,
  FortyTwoLocation,
  Location,
} from "./types";

const API_BASE = "https://api.intra.42.fr/v2";

/**
 * Lazy getter for campus ID to ensure environment variables are loaded.
 */
const campusId = () => parseInt(process.env.CAMPUS_ID ?? "33", 10);

class FortyTwoClient {
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  /**
   * OAuth 2.0 Client Credentials flow with token caching.
   */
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

    const data        = await res.json();
    this.accessToken  = data.access_token;
    this.tokenExpiry  = Date.now() + data.expires_in * 1000;

    return this.accessToken!;
  }

  /**
   * Core GET wrapper with configurable timeout, automatic 429 Retry-After
   * handling, and retry-with-backoff for transient failures (timeouts, etc.).
   */
  async get(endpoint: string, timeoutMs = 20_000, _retries = 2): Promise<any> {
    const token      = await this.getValidToken();
    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        signal:  controller.signal,
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 429) {
        const wait = parseInt(res.headers.get("Retry-After") ?? "5", 10);
        console.warn(`[42 API] Rate limited — waiting ${wait}s...`);
        await new Promise((r) => setTimeout(r, wait * 1000));
        return this.get(endpoint, timeoutMs, _retries);
      }

      if (res.status === 401 && _retries > 0) {
        console.warn(`[42 API] 401 Unauthorized on ${endpoint} — clearing token and retrying...`);
        this.accessToken = null;
        this.tokenExpiry = 0;
        return this.get(endpoint, timeoutMs, _retries - 1);
      }

      if (!res.ok) throw new Error(`[42 API] ${res.status} ${endpoint}`);
      return res.json();
    } catch (err: any) {
      if (err?.name === "AbortError" && _retries > 0) {
        const backoff = (3 - _retries) * 2_000; // 2s, 4s
        console.warn(`[42 API] ⏱ Timeout on ${endpoint} — retrying in ${backoff / 1000}s (${_retries} left)`);
        await new Promise((r) => setTimeout(r, backoff));
        return this.get(endpoint, timeoutMs, _retries - 1);
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Full campus roster — piscine + cadets + alumni.
   * Paginated retrieval, costs ~2-4 req.
   */
  async getCampusUsers(): Promise<FortyTwoCampusUser[]> {
    const results: FortyTwoCampusUser[] = [];
    let page = 1;

    while (true) {
      const data = await this.get(
        `/campus/${campusId()}/users?page[size]=100&page[number]=${page}`
      );
      if (!data?.length) break;
      results.push(...data);
      if (data.length < 100) break;
      page++;
    }
    return results;
  }

  /**
   * All active sessions on campus right now.
   * Costs 1 req.
   */
  async getActiveLocations(): Promise<FortyTwoLocation[]> {
    const results: FortyTwoLocation[] = [];
    let page = 1;

    while (true) {
      const data = await this.get(
        `/campus/${campusId()}/locations?filter[active]=true&page[size]=100&page[number]=${page}`
      );
      if (!data?.length) break;
      results.push(...data);
      if (data.length < 100) break;
      page++;
    }
    return results;
  }

  /**
   * All project records for one student.
   * Costs 1 req.
   */
  getStudentProjects(userId: number) {
    return this.get(`/users/${userId}/projects_users?page[size]=100`);
  }

  /**
   * Total seconds on campus over the past N days.
   * Costs 1 req.
   */
  async getStudentLogtime(userId: number, days = 7): Promise<number> {
    const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    const to   = new Date().toISOString();

    const locs: Location[] = await this.get(
      `/users/${userId}/locations?range[begin_at]=${from},${to}`
    );

    return Math.floor(
      locs.reduce((acc, loc) => {
        const start = new Date(loc.begin_at).getTime();
        const end   = loc.end_at ? new Date(loc.end_at).getTime() : Date.now();
        return acc + (end - start);
      }, 0) / 1000
    );
  }

  /**
   * Single team with scale_teams[] inline — the core of scale team sync.
   * Costs 1 req per team.
   */
  async getTeam(teamId: number): Promise<any> {
    return this.get(`/teams/${teamId}`, 10_000);
  }

  /**
   * Full user profile with cursus history.
   * Used strictly for initialization and level recovery.
   */
  async getUser(userId: number) {
    return this.get(`/users/${userId}`);
  }
}

export const ftClient = new FortyTwoClient();