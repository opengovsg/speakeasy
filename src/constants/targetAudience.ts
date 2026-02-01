/** Target audience / reading level. Single source for options and grade mapping. */
export type TargetLevel = "professionals" | "general" | "widest";

/** Mapping from target level to Flesch-Kincaid grade level. */
export const TARGET_GRADE_MAP: Record<TargetLevel, number> = {
  professionals: 13, // University (minimum)
  general: 8, // Secondary 1-2 (grades 7-8)
  widest: 6, // Primary 4-6 (grades 4-6)
};

/** Options for the target audience selector (value, labels, descriptions). */
export const TARGET_OPTIONS = [
  {
    value: "professionals" as const,
    title: "Professionals or Academia",
    main: "Reserved for technical writing that has a clear audience.",
    additional: "You're writing for a population that can read at university graduate level.",
  },
  {
    value: "general" as const,
    title: "General public",
    main: "Recommended for most public communications.",
    additional: "This assumes a minimum reading level of a Secondary 1-2 student.",
  },
  {
    value: "widest" as const,
    title: "Widest reach",
    main: "Recommended for critical and essential service communications.",
    additional:
      "You're aiming for near-universally accessible content. The content will be assessed against Primary 6 reading levels.",
  },
] as const;
