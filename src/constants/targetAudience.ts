/** Target audience / reading level. Single source for options and grade mapping. */
export type TargetLevel = "professionals" | "general" | "widest";

/** Mapping from target level to Flesch-Kincaid grade level. */
export const TARGET_GRADE_MAP: Record<TargetLevel, number> = {
  professionals: 13, // University (minimum)
  general: 8, // Secondary 1-2 (grades 7-8)
  widest: 6, // Primary 4-6 (grades 4-6)
};
