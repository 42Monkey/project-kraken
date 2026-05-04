"use client";

import { useState, useEffect, useCallback } from "react";

/**
 * A useState wrapper that persists value to localStorage.
 * On first render, it reads from localStorage (falling back to `defaultValue`).
 * Every state update is written back to localStorage.
 *
 * @param key       localStorage key (should be unique per setting)
 * @param defaultValue  fallback when nothing is stored
 */
export function usePersistedState<T>(key: string, defaultValue: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return defaultValue;
    try {
      const stored = localStorage.getItem(key);
      if (stored !== null) return JSON.parse(stored) as T;
    } catch {
      // corrupted or missing — fall through
    }
    return defaultValue;
  });

  // Sync to localStorage on every change
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // quota exceeded or private browsing — ignore
    }
  }, [key, value]);

  return [value, setValue];
}
