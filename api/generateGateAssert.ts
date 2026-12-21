import { MODEL_LIMITS } from "./generateGate";
import type { GateIp, GateResult, GateStore } from "./generateGate";

const storeCounts = (store: GateStore): number[] => [
  store.globalDay,
  store.globalHour,
  store.globalMinute,
  store.perIpDay.a,
  store.perIpDay.b,
  store.perIpHour.a,
  store.perIpHour.b,
  store.perIpMinute.a,
  store.perIpMinute.b,
];

const storeLimits = (): number[] => [
  MODEL_LIMITS.globalDay,
  MODEL_LIMITS.globalHour,
  MODEL_LIMITS.globalMinute,
  MODEL_LIMITS.perIpDay,
  MODEL_LIMITS.perIpDay,
  MODEL_LIMITS.perIpHour,
  MODEL_LIMITS.perIpHour,
  MODEL_LIMITS.perIpMinute,
  MODEL_LIMITS.perIpMinute,
];

export const gateStoresEqual = (left: GateStore, right: GateStore): boolean =>
  JSON.stringify(storeCounts(left)) === JSON.stringify(storeCounts(right));

/** Increment-then-check can push a window one past its limit; further hits are outside the model. */
export const gateStoreWithinBound = (store: GateStore): boolean => {
  const limits = storeLimits();

  return storeCounts(store).every((count, index) => {
    const limit = limits[index];

    return limit !== undefined && count <= limit + 1;
  });
};

/**
 * Keep a step that stays inside the one-overshoot bound.
 * Also keep a step that jumps by more than one, so the bound invariant can fail.
 * A further single hit past that bound is outside the model.
 */
export const recordGateStep = (before: GateStore, after: GateStore): boolean => {
  if (gateStoreWithinBound(after)) {
    return true;
  }

  const previous = storeCounts(before);

  return storeCounts(after).some((count, index) => {
    const prior = previous[index];

    return prior !== undefined && count > prior + 1;
  });
};

export const earlyRejectLeavesStore = (
  status: GateResult["status"] | "none",
  before: GateStore,
  after: GateStore
): boolean => {
  if (status !== 403 && status !== 413 && status !== 415) {
    return true;
  }

  return gateStoresEqual(before, after);
};

export const perIpRejectLeavesGlobal = (
  status: GateResult["status"] | "none",
  ip: GateIp,
  before: GateStore,
  after: GateStore
): boolean => {
  if (status !== 429) {
    return true;
  }

  const perIpRejected =
    after.perIpMinute[ip] > MODEL_LIMITS.perIpMinute ||
    after.perIpHour[ip] > MODEL_LIMITS.perIpHour ||
    after.perIpDay[ip] > MODEL_LIMITS.perIpDay;

  if (!perIpRejected) {
    return true;
  }

  return (
    after.globalMinute === before.globalMinute &&
    after.globalHour === before.globalHour &&
    after.globalDay === before.globalDay
  );
};
