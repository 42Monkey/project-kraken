// src/app/(protected)/projects/types.ts

import { Coalition } from "@prisma/client";

export type ProjectView = 'piscine' | 'core' | 'outer';
export type BatchMode   = 'current' | 'campus';

export type Project = {
  slug:       string;
  final_mark: number | null;
  occurrence: number;
  status:     string;
  validated:  boolean;
  is_perfect: boolean;
};

export type Student = {
  id:         number;
  login:      string;
  level:      number;
  total?:     number;
  grade?:     string;
  rank:       number;
  coalition:  Coalition | null;
  projects:   Project[];
  pool_month?: string | null;
  pool_year?:  string | null;
};

export type SortKey       = 'rank' | 'login' | 'level' | 'total';
export type SortDirection = 'asc' | 'desc';
export type SortConfig    = { key: SortKey; direction: SortDirection };
export type CoalitionFilter = 'all' | Coalition;

export type ColGroup = {
  label: string;
  slugs: string[];
};

export const GRADE_COLOR: Record<string, string> = {
  "A":  "#4ade80",
  "B+": "#60a5fa",
  "B":  "#818cf8",
  "C+": "#fb923c",
  "C":  "#fbbf24",
  "—":  "#3f3f46",
};

