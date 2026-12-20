export type RewriteStatus = "pending" | "ok" | "abort" | "error";

export type GuardStatus = "pending" | "safe" | "unsafe";

export type CombinedOutcome = "pending" | "allowed" | "blocked" | "aborted" | "failed";

export const combineGuardrailOutcome = (
  rewrite: RewriteStatus,
  guard: GuardStatus
): CombinedOutcome => {
  if (guard === "unsafe") {
    return "blocked";
  }

  if (guard === "pending" || rewrite === "pending") {
    return "pending";
  }

  if (rewrite === "abort") {
    return "aborted";
  }

  if (rewrite === "error") {
    return "failed";
  }

  return "allowed";
};
