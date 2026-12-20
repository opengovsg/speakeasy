/** Benchmark/guardrail thresholds (Flesch-Kincaid grade level). */
export const PASSING_MAX_GRADE_LEVEL_SEC1_2 = 8;
export const PASSING_MAX_GRADE_LEVEL_SEC3_4 = 10;

/**
 * Education level mapping result
 */
interface EducationLevel {
  level: string;
}

/**
 * Get education level from Flesch-Kincaid grade only.
 * Note: This does NOT use Reading Ease. Grade and Reading Ease are different formulas
 * (same inputs: sentence length, word length), so the same text can have e.g. grade 7
 * ("Secondary 1-2") but Reading Ease < 60.
 *
 * Mapping: American grade → Singapore education level
 * - below 1: Preschool
 * - 1-3: Primary 1-3
 * - 4-6: Primary 4-6
 * - 7-8: Secondary 1-2
 * - 9-10: Secondary 3-4
 * - 11-12: Pre-university/JC
 * - 13+: University
 */
export const getEducationLevel = (gradeLevel: number): EducationLevel => {
  if (gradeLevel < 1) {
    return { level: "Preschool" };
  }

  if (gradeLevel <= 3) {
    return { level: "Primary 1-3" };
  }

  if (gradeLevel <= 6) {
    return { level: "Primary 4-6" };
  }

  if (gradeLevel <= PASSING_MAX_GRADE_LEVEL_SEC1_2) {
    return { level: "Secondary 1-2" };
  }

  if (gradeLevel <= PASSING_MAX_GRADE_LEVEL_SEC3_4) {
    return { level: "Secondary 3-4" };
  }

  if (gradeLevel <= 12) {
    return { level: "Pre-University/JC" };
  }

  return { level: "University" };
};
