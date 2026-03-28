/**
 * BLACKLIST — exam accounts, tutor accounts, and other non-student logins.
 * Imported by all lane and init files to prevent polluted data.
 */
export const BLACKLIST: string[] = [
  "armel-student",
  "cybersecbkk14",
  "cybersecbkk34",
  "exabangk",
  "exambang",
  "pbkka", "pbkkb", "pbkkc", "pbkkd", "pbkke", "pbkkf", "pbkkg",
  "pbkkh", "pbkki", "pbkkj", "pbkkk", "pbkkl", "pbkkm", "pbkkn",
  "pbkko", "pbkkp", "pbkkq", "pbkkr", "pbkks", "pbkkt", "pbkku",
  "pbkkv", "pbkkw", "pbkkx", "pbkky", "pbkkz",
  "exambkk01", "exambkk02",
  "pexambkk01", "pexambkk02", "pexambkk03", "pexambkk04", "pexambkk05",
  "pexambkk06", "pexambkk07", "pexambkk08", "pexambkk09", "pexambkk10",
  "pexambkk11", "pexambkk12", "pexambkk13", "pexambkk14", "pexambkk15",
  "pexambkk16",
  "tbangkoka", "tbangkokb", "tbangkokc", "tbangkokd", "tbangkoke",
  "tbangkokf", "tbangkokg", "tbangkokh", "tbangkoki", "tbangkokj",
  "tbangkokk", "tbangkokl", "tbangkokm", "tbangkokn", "tbangkoko",
  "tbangkokp",
  "tbkkai01", "tbkkai02", "tbkkai03", "tbkkai04", "tbkkai05",
  "tbkkai06", "tbkkai07", "tbkkai08", "tbkkai09", "tbkkai10",
  "tbkkai11", "tbkkai12", "tbkkai13", "tbkkai14", "tbkkai15",
  "tbkkai16", "tbkkai17", "tbkkai18", "tbkkai19", "tbkkai20",
  "tbkkai21", "tbkkai22", "tbkkai23", "tbkkai24", "tbkkai25",
  "tbkkcy01", "tbkkcy02", "tbkkcy03", "tbkkcy04", "tbkkcy05",
  "tbkkcy06", "tbkkcy07", "tbkkcy08", "tbkkcy09", "tbkkcy10",
  "tbkkcy11", "tbkkcy12", "tbkkcy13", "tbkkcy14", "tbkkcy15",
  "tbkkcy16", "tbkkcy17", "tbkkcy18", "tbkkcy19", "tbkkcy20",
  "tbkkcy21", "tbkkcy22", "tbkkcy23", "tbkkcy24", "tbkkcy25",
  "tbkkpy01", "tbkkpy02", "tbkkpy03", "tbkkpy04", "tbkkpy05",
  "tbkkpy06", "tbkkpy07", "tbkkpy08", "tbkkpy09", "tbkkpy10",
  "tbkkpy11", "tbkkpy12", "tbkkpy13", "tbkkpy14", "tbkkpy15",
  "tbkkpy16", "tbkkpy17", "tbkkpy18", "tbkkpy19", "tbkkpy20",
  "tbkkpy21", "tbkkpy22", "tbkkpy23", "tbkkpy24", "tbkkpy25",
  "tbkkweb01", "tbkkweb02", "tbkkweb03", "tbkkweb04", "tbkkweb05",
  "tbkkweb06", "tbkkweb07", "tbkkweb08", "tbkkweb09", "tbkkweb10",
  "tbkkweb11", "tbkkweb12", "tbkkweb13", "tbkkweb14", "tbkkweb15",
  "tbkkweb16", "tbkkweb17", "tbkkweb18", "tbkkweb19", "tbkkweb20",
  "tbkkweb21", "tbkkweb22", "tbkkweb23", "tbkkweb24", "tbkkweb25",
  "rbangkok",
  "dembangk",
  "tutor-bkk",
];

// Cursus IDs on the 42 API
export const CURSUS_PISCINE = 9;
export const CURSUS_CADET   = 21;

// Throttling and Batching configurations
export const BATCH_SIZE     = 10;
export const BATCH_DELAY_MS = 500;

/**
 * Shared delay helper
 */
export const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Batch processing helper to handle expensive O(N) tasks 
 * while staying under the 2 req/s 42 API limit.
 */
export async function runBatched<T>(
  items: T[],
  task: (item: T) => Promise<any>,
  batchSize = BATCH_SIZE,
  delayMs = BATCH_DELAY_MS,
): Promise<void> {
  for (let i = 0; i < items.length; i += batchSize) {
    const currentBatch = items.slice(i, i + batchSize);
    
    // We use settled to ensure one failing task doesn't kill the whole lane
    await Promise.allSettled(currentBatch.map(task));
    
    if (i + batchSize < items.length) {
      await delay(delayMs);
    }
  }
}