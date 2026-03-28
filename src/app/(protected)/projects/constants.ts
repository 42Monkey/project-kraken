// src/app/(protected)/projects/constants.ts

// ─── Piscine ──────────────────────────────────────────────────────────────────

export const PISCINE_SHELL = ["c-piscine-shell-00", "c-piscine-shell-01"];

export const PISCINE_C = [
  "c-piscine-c-00", "c-piscine-c-01", "c-piscine-c-02", "c-piscine-c-03",
  "c-piscine-c-04", "c-piscine-c-05", "c-piscine-c-06", "c-piscine-c-07",
  "c-piscine-c-08", "c-piscine-c-09", "c-piscine-c-10", "c-piscine-c-11",
  "c-piscine-c-12", "c-piscine-c-13",
];

export const PISCINE_RUSH  = ["c-piscine-rush-00", "c-piscine-rush-01", "c-piscine-rush-02"];
export const PISCINE_BSQ   = ["c-piscine-bsq"];
export const PISCINE_EXAMS = ["c-piscine-exam-00", "c-piscine-exam-01", "c-piscine-exam-02", "c-piscine-final-exam"];

export const PISCINE_COL_GROUPS = [
  { label: "SHELL", slugs: PISCINE_SHELL },
  { label: "C",     slugs: PISCINE_C     },
  { label: "RUSH",  slugs: PISCINE_RUSH  },
  { label: "BSQ",   slugs: PISCINE_BSQ   },
  { label: "EXAM",  slugs: PISCINE_EXAMS },
];

// ─── Core ─────────────────────────────────────────────────────────────────────
// Slugs confirmed from 42 API via DB query on real cadet data

export const CORE_RANK0 = ["42cursus-libft"];

export const CORE_RANK1 = [
  "42cursus-ft_printf",
  "42cursus-get_next_line",
  "born2beroot",
];

export const CORE_RANK2 = [
  // Graphics branch — pick one
  "so_long",
  "42cursus-fdf",
  "42cursus-fract-ol",
  // IPC branch — pick one
  "minitalk",
  "pipex",
  "exam-rank-02",
];

export const CORE_RANK3 = [
  "42cursus-push_swap",
  "42cursus-minishell",
  "42cursus-philosophers",
  "exam-rank-03",
];

export const CORE_RANK4 = [
  // 3D branch — pick one
  "cub3d",
  "minirt",
  "netpractice",
  "cpp-module-00", "cpp-module-01", "cpp-module-02", "cpp-module-03", "cpp-module-04",
  "cpp-module-05", "cpp-module-06", "cpp-module-07", "cpp-module-08", "cpp-module-09",
  "exam-rank-04",
];

export const CORE_RANK5 = [
  "ft_irc",
  "inception",
  "webserv",
  "exam-rank-05",
];

export const CORE_RANK6 = [
  "ft_transcendence",
  "42_collaborative_resume",  // ← ADDED Collaborative Resume
  "exam-rank-06",
];

export const ALL_CORE_SLUGS = [
  ...CORE_RANK0,
  ...CORE_RANK1,
  ...CORE_RANK2,
  ...CORE_RANK3,
  ...CORE_RANK4,
  ...CORE_RANK5,
  ...CORE_RANK6,
];

export const CORE_COL_GROUPS = [
  { label: "R00", slugs: CORE_RANK0 },
  { label: "R01", slugs: CORE_RANK1 },
  { label: "R02", slugs: CORE_RANK2 },
  { label: "R03", slugs: CORE_RANK3 },
  { label: "R04", slugs: CORE_RANK4 },
  { label: "R05", slugs: CORE_RANK5 },
  { label: "R06", slugs: CORE_RANK6 },
];

// ─── Slug labels ──────────────────────────────────────────────────────────────

export const SLUG_LABEL: Record<string, string> = {
  // Piscine
  "c-piscine-shell-00": "sh00", "c-piscine-shell-01": "sh01",
  "c-piscine-c-00": "c00", "c-piscine-c-01": "c01", "c-piscine-c-02": "c02",
  "c-piscine-c-03": "c03", "c-piscine-c-04": "c04", "c-piscine-c-05": "c05",
  "c-piscine-c-06": "c06", "c-piscine-c-07": "c07", "c-piscine-c-08": "c08",
  "c-piscine-c-09": "c09", "c-piscine-c-10": "c10", "c-piscine-c-11": "c11",
  "c-piscine-c-12": "c12", "c-piscine-c-13": "c13",
  "c-piscine-rush-00": "r00", "c-piscine-rush-01": "r01", "c-piscine-rush-02": "r02",
  "c-piscine-bsq": "bsq",
  "c-piscine-exam-00": "e00", "c-piscine-exam-01": "e01",
  "c-piscine-exam-02": "e02", "c-piscine-final-exam": "fin",

  // Core — R00/R01/R02/R03
  "42cursus-libft":          "libft",
  "42cursus-ft_printf":      "printf",
  "42cursus-get_next_line":  "gnl",
  "born2beroot":             "b2b",
  "so_long":                 "long",
  "42cursus-fdf":            "fdf",
  "42cursus-fract-ol":       "frac",
  "minitalk":                "talk",
  "pipex":                   "pipex",
  "42cursus-push_swap":      "push",
  "42cursus-minishell":      "hell",
  "42cursus-philosophers":   "philo",

  // Core — R04
  "cub3d":                   "cub3d",
  "minirt":                  "minirt",
  "netpractice":             "net",
  "cpp-module-00": "cpp00", "cpp-module-01": "cpp01", "cpp-module-02": "cpp02",
  "cpp-module-03": "cpp03", "cpp-module-04": "cpp04", "cpp-module-05": "cpp05",
  "cpp-module-06": "cpp06", "cpp-module-07": "cpp07", "cpp-module-08": "cpp08",
  "cpp-module-09": "cpp09",

  // Core — R05/R06
  "ft_irc":                   "irc",
  "inception":                "inc",
  "webserv":                  "web",
  "ft_transcendence":         "trans",
  "42_collaborative_resume":  "resume",

  // Cadet exams
  "exam-rank-02": "exam02",
  "exam-rank-03": "exam03",
  "exam-rank-04": "exam04",
  "exam-rank-05": "exam05",
  "exam-rank-06": "exam06",
};

// ─── Piscine scoring ──────────────────────────────────────────────────────────

export const GRADE_THRESHOLDS = [
  { grade: "A",  min: 3320 },
  { grade: "B+", min: 2990 },
  { grade: "B",  min: 2300 },
  { grade: "C+", min: 2070 },
  { grade: "C",  min: 1840 },
];

export const EXAM_WEIGHTS: Record<string, number> = {
  "c-piscine-exam-00":    3,
  "c-piscine-exam-01":    6,
  "c-piscine-exam-02":    6,
  "c-piscine-final-exam": 12,
};

// ─── Active piscine batch (from .env) ────────────────────────────────────────

export const CURRENT_PISCINE_MONTH = process.env.NEXT_PUBLIC_PISCINE_MONTH ?? "march";
export const CURRENT_PISCINE_YEAR  = process.env.NEXT_PUBLIC_PISCINE_YEAR  ?? "2026";