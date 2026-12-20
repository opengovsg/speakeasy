export const GENERATE_GUARD_ORDER = [
  "geo",
  "contentType",
  "bodySize",
  "perIpMinute",
  "perIpHour",
  "perIpDay",
  "globalMinute",
  "globalHour",
  "globalDay",
] as const;

export type GenerateGuard = (typeof GENERATE_GUARD_ORDER)[number];

export type GateIp = "a" | "b";

export type GateCountry = "SG" | "US" | "unknown";

export interface GateRequest {
  readonly country: GateCountry;
  readonly ip: GateIp;
  readonly json: boolean;
  readonly oversized: boolean;
}

export interface GateStore {
  globalDay: number;
  globalHour: number;
  globalMinute: number;
  perIpDay: Record<GateIp, number>;
  perIpHour: Record<GateIp, number>;
  perIpMinute: Record<GateIp, number>;
}

export interface GateResult {
  readonly status: 200 | 403 | 413 | 415 | 429;
  readonly store: GateStore;
}

/** Small stand-in limits so the TLA-ts search stays finite. Production limits live in contentLimits. */
export const MODEL_LIMITS = {
  globalDay: 4,
  globalHour: 3,
  globalMinute: 2,
  perIpDay: 3,
  perIpHour: 2,
  perIpMinute: 1,
} as const;

export const emptyGateStore = (): GateStore => ({
  globalDay: 0,
  globalHour: 0,
  globalMinute: 0,
  perIpDay: { a: 0, b: 0 },
  perIpHour: { a: 0, b: 0 },
  perIpMinute: { a: 0, b: 0 },
});

const cloneStore = (store: GateStore): GateStore => ({
  globalDay: store.globalDay,
  globalHour: store.globalHour,
  globalMinute: store.globalMinute,
  perIpDay: { ...store.perIpDay },
  perIpHour: { ...store.perIpHour },
  perIpMinute: { ...store.perIpMinute },
});

const hitPerIp = (
  store: GateStore,
  window: "perIpMinute" | "perIpHour" | "perIpDay",
  ip: GateIp
): boolean => {
  store[window][ip] += 1;

  return store[window][ip] <= MODEL_LIMITS[window];
};

const hitGlobal = (
  store: GateStore,
  window: "globalMinute" | "globalHour" | "globalDay"
): boolean => {
  store[window] += 1;

  return store[window] <= MODEL_LIMITS[window];
};

const guardStatus = (
  guard: GenerateGuard,
  store: GateStore,
  request: GateRequest
): GateResult["status"] | null => {
  if (guard === "geo") {
    return request.country === "US" ? 403 : null;
  }

  if (guard === "contentType") {
    return request.json ? null : 415;
  }

  if (guard === "bodySize") {
    return request.oversized ? 413 : null;
  }

  if (guard === "perIpMinute" || guard === "perIpHour" || guard === "perIpDay") {
    return hitPerIp(store, guard, request.ip) ? null : 429;
  }

  return hitGlobal(store, guard) ? null : 429;
};

export const applyGenerateGate = (store: GateStore, request: GateRequest): GateResult => {
  const next = cloneStore(store);

  for (const guard of GENERATE_GUARD_ORDER) {
    const status = guardStatus(guard, next, request);

    if (status !== null) {
      return { status, store: next };
    }
  }

  return { status: 200, store: next };
};
