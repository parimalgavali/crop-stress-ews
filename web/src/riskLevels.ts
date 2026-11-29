import type { Level } from "./api";

/** Shared ordering for field sorting, static predictions and Live summaries. */
export const LEVEL_RANK: Readonly<Record<Level, number>> = { green: 0, amber: 1, red: 2 };
