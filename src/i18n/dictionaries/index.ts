import type { Locale } from "../config";
import { ar } from "./ar";
import { en, type Dict } from "./en";

export const dictionaries: Record<Locale, Dict> = { ar, en };
export type { Dict };
