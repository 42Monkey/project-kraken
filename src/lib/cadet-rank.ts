// src/lib/cadet-rank.ts

export const RANK_SLUGS: Record<string, string[]> = {
  R06: ["ft_transcendence", "exam-rank-06"],
  R05: ["ft_irc", "inception", "webserv", "exam-rank-05"],
  R04: [
    "cub3d", "minirt", "netpractice",
    "cpp-module-00", "cpp-module-01", "cpp-module-02", "cpp-module-03", "cpp-module-04",
    "cpp-module-05", "cpp-module-06", "cpp-module-07", "cpp-module-08", "cpp-module-09",
    "exam-rank-04",
  ],
  R03: ["42cursus-push_swap", "42cursus-minishell", "42cursus-philosophers", "exam-rank-03"],
  R02: ["so_long", "42cursus-fdf", "42cursus-fract-ol", "minitalk", "pipex", "exam-rank-02"],
  R01: ["42cursus-ft_printf", "42cursus-get_next_line", "born2beroot"],
  R00: ["42cursus-libft"],
};

/**
 * All slugs needed to compute rank — used in Prisma 'in' filter.
 * This flattens the RANK_SLUGS object into a single string array.
 */
export const ALL_RANK_SLUGS = Object.values(RANK_SLUGS).flat();

/**
 * Determines the rank string based on validated projects.
 * @returns "Outer" for transcendence, "Rank XX" for highest project reached, or null.
 */
export function getCadetRank(validatedSlugs: string[]): string | null {
  const slugSet = new Set(validatedSlugs);

  // 1. Completion check
  if (slugSet.has("ft_transcendence")) return "Outer";

  // 2. Hierarchy check (starting from highest)
  const ranks = ["R06", "R05", "R04", "R03", "R02", "R01", "R00"];
  
  for (const rankKey of ranks) {
    if (RANK_SLUGS[rankKey].some((slug) => slugSet.has(slug))) {
      return `Rank ${rankKey.slice(1)}`; // "R05" -> "Rank 05"
    }
  }

  return null;
}