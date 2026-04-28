import blacklistData from "./config/blacklist.json";
import tutorData from "./config/tutors.json";

/**
 * PORTABILITY: Both lists are now decoupled from the logic.
 * We specifically map to the 'logins' array to ignore the comment key.
 */
export const BLACKLIST: string[] = blacklistData.logins;
export const TUTORS: string[] = tutorData.logins;

export const CURSUS_PISCINE = 9;
export const CURSUS_CADET   = 21;

export const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * SEQUENTIAL RUNNER
 * Processes tasks one by one with a safety buffer to respect the 2 req/s 42 API limit.
 */
export async function runSequential<T>(
  items: T[],
  task: (item: T) => Promise<any>,
  delayMs = 650
): Promise<void> {
  for (const item of items) {
    await task(item);
    await delay(delayMs);
  }
}