import { FortyTwoUserWithGroups, Location } from "./types";

const CAMPUS_BANGKOK = 37;
const API_BASE = "https://api.intra.42.fr/v2";

class FortyTwoClient {
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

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

  getPisciners = (): Promise<FortyTwoUserWithGroups[]> =>
    this.request(
      `/campus/${CAMPUS_BANGKOK}/users?filter[pool_month]=january&filter[pool_year]=2026&page[number]=1&page[size]=140`
    );

  getLocations = (page = 1) =>
    this.request(
      `/campus/${CAMPUS_BANGKOK}/locations?filter[active]=true&page[size]=100&page[number]=${page}`
    );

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

export const ftClient = new FortyTwoClient();