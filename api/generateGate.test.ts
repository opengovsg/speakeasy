import { describe, expect, test } from "bun:test";

import { CONTENT_LIMITS } from "../src/lib/contentLimits";
import {
  GENERATE_GUARD_ORDER,
  MODEL_LIMITS,
  applyGenerateGate,
  emptyGateStore,
} from "./generateGate";
import {
  earlyRejectLeavesStore,
  gateStoreWithinBound,
  perIpRejectLeavesGlobal,
} from "./generateGateAssert";
import {
  bodySizeRejected,
  contentTypeRejected,
  geoRejected,
  tokenAllowed,
} from "./generateGateChecks";

const okRequest = {
  country: "SG" as const,
  ip: "a" as const,
  json: true,
  oversized: false,
};

describe("generateGate", () => {
  test("rejects the same geo, content type, and body the middleware rejects", () => {
    expect(geoRejected("US")).toBe(true);
    expect(geoRejected("SG")).toBe(false);
    expect(geoRejected(null)).toBe(false);
    expect(contentTypeRejected("POST", undefined)).toBe(true);
    expect(contentTypeRejected("POST", "text/plain")).toBe(true);
    expect(contentTypeRejected("POST", "application/json")).toBe(false);
    expect(contentTypeRejected("GET", undefined)).toBe(false);
    expect(bodySizeRejected(undefined)).toBe(false);
    expect(bodySizeRejected(String(CONTENT_LIMITS.maxBodyBytes))).toBe(false);
    expect(bodySizeRejected(String(CONTENT_LIMITS.maxBodyBytes + 1))).toBe(true);
    expect(tokenAllowed(MODEL_LIMITS.perIpMinute, MODEL_LIMITS.perIpMinute)).toBe(true);
    expect(tokenAllowed(MODEL_LIMITS.perIpMinute + 1, MODEL_LIMITS.perIpMinute)).toBe(false);
  });

  test("runs geo, content type, and body size before any limiter", () => {
    expect(GENERATE_GUARD_ORDER.slice(0, 3)).toEqual(["geo", "contentType", "bodySize"]);
  });

  test("runs every per-IP limiter before any global limiter", () => {
    const firstGlobal = GENERATE_GUARD_ORDER.findIndex((guard) => guard.startsWith("global"));
    const lastPerIp = GENERATE_GUARD_ORDER.findLastIndex((guard) => guard.startsWith("perIp"));

    expect(lastPerIp).toBeGreaterThan(-1);
    expect(firstGlobal).toBeGreaterThan(lastPerIp);
  });

  test("runs tighter windows before wider ones", () => {
    expect(GENERATE_GUARD_ORDER.indexOf("perIpMinute")).toBeLessThan(
      GENERATE_GUARD_ORDER.indexOf("perIpHour")
    );
    expect(GENERATE_GUARD_ORDER.indexOf("perIpHour")).toBeLessThan(
      GENERATE_GUARD_ORDER.indexOf("perIpDay")
    );
    expect(GENERATE_GUARD_ORDER.indexOf("globalMinute")).toBeLessThan(
      GENERATE_GUARD_ORDER.indexOf("globalHour")
    );
    expect(GENERATE_GUARD_ORDER.indexOf("globalHour")).toBeLessThan(
      GENERATE_GUARD_ORDER.indexOf("globalDay")
    );
  });

  test("an allowed request increments every window once", () => {
    const result = applyGenerateGate(emptyGateStore(), okRequest);

    expect(result.status).toBe(200);
    expect(result.store.perIpMinute.a).toBe(1);
    expect(result.store.perIpHour.a).toBe(1);
    expect(result.store.perIpDay.a).toBe(1);
    expect(result.store.globalMinute).toBe(1);
    expect(result.store.globalHour).toBe(1);
    expect(result.store.globalDay).toBe(1);
  });

  test("a second IP is allowed until the global minute window fills", () => {
    const first = applyGenerateGate(emptyGateStore(), okRequest);
    const second = applyGenerateGate(first.store, { ...okRequest, ip: "b" });

    expect(second.status).toBe(200);
    expect(second.store.globalMinute).toBe(MODEL_LIMITS.globalMinute);

    const thirdStore = emptyGateStore();
    thirdStore.globalMinute = MODEL_LIMITS.globalMinute;
    const third = applyGenerateGate(thirdStore, okRequest);

    expect(third.status).toBe(429);
    expect(third.store.globalMinute).toBe(MODEL_LIMITS.globalMinute + 1);
  });

  test("geo, content-type, and size rejects leave every counter at zero", () => {
    for (const request of [
      { ...okRequest, country: "US" as const },
      { ...okRequest, json: false },
      { ...okRequest, oversized: true },
    ]) {
      const result = applyGenerateGate(emptyGateStore(), request);

      expect(result.status).toBeGreaterThanOrEqual(400);
      expect(result.store).toEqual(emptyGateStore());
    }
  });

  test("a per-minute rejection does not increment hour, day, or global counters", () => {
    const first = applyGenerateGate(emptyGateStore(), okRequest);
    const rejected = applyGenerateGate(first.store, okRequest);

    expect(rejected.status).toBe(429);
    expect(rejected.store.perIpMinute.a).toBe(MODEL_LIMITS.perIpMinute + 1);
    expect(rejected.store.perIpHour.a).toBe(1);
    expect(rejected.store.perIpDay.a).toBe(1);
    expect(rejected.store.globalMinute).toBe(1);
    expect(rejected.store.globalHour).toBe(1);
    expect(rejected.store.globalDay).toBe(1);
  });

  test("a per-IP rejection does not increment global counters", () => {
    const store = emptyGateStore();
    store.perIpHour.a = MODEL_LIMITS.perIpHour;

    const rejected = applyGenerateGate(store, okRequest);

    expect(rejected.status).toBe(429);
    expect(rejected.store.globalMinute).toBe(0);
    expect(rejected.store.globalHour).toBe(0);
    expect(rejected.store.globalDay).toBe(0);
    expect(perIpRejectLeavesGlobal(rejected.status, "a", store, rejected.store)).toBe(true);
  });

  test("early rejects leave the store unchanged and stay inside the model bound", () => {
    const before = emptyGateStore();
    const rejected = applyGenerateGate(before, { ...okRequest, country: "US" });

    expect(earlyRejectLeavesStore(rejected.status, before, rejected.store)).toBe(true);
    expect(gateStoreWithinBound(rejected.store)).toBe(true);
  });

  test("assert helpers reject a counted early reject and a per-IP reject that touched global", () => {
    const before = emptyGateStore();
    const counted = emptyGateStore();
    counted.perIpMinute.a = 1;

    expect(earlyRejectLeavesStore(403, before, counted)).toBe(false);
    expect(earlyRejectLeavesStore(200, before, counted)).toBe(true);

    const perIp = emptyGateStore();
    perIp.perIpMinute.a = MODEL_LIMITS.perIpMinute + 1;
    perIp.globalMinute = 1;

    expect(perIpRejectLeavesGlobal(429, "a", before, perIp)).toBe(false);
    expect(gateStoreWithinBound(before)).toBe(true);
  });
});
