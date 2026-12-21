import { describe, expect, test } from "bun:test";

import { MODEL_LIMITS, emptyGateStore } from "./generateGate";
import type { GateIp, GateStore } from "./generateGate";
import {
  earlyRejectLeavesStore,
  gateStoreWithinBound,
  gateStoresEqual,
  perIpRejectLeavesGlobal,
  recordGateStep,
} from "./generateGateAssert";

const STORE_FIELDS: {
  readonly bound: number;
  readonly write: (store: GateStore, value: number) => void;
}[] = [
  {
    bound: MODEL_LIMITS.globalDay,
    write: (store, value) => {
      store.globalDay = value;
    },
  },
  {
    bound: MODEL_LIMITS.globalHour,
    write: (store, value) => {
      store.globalHour = value;
    },
  },
  {
    bound: MODEL_LIMITS.globalMinute,
    write: (store, value) => {
      store.globalMinute = value;
    },
  },
  {
    bound: MODEL_LIMITS.perIpDay,
    write: (store, value) => {
      store.perIpDay.a = value;
    },
  },
  {
    bound: MODEL_LIMITS.perIpDay,
    write: (store, value) => {
      store.perIpDay.b = value;
    },
  },
  {
    bound: MODEL_LIMITS.perIpHour,
    write: (store, value) => {
      store.perIpHour.a = value;
    },
  },
  {
    bound: MODEL_LIMITS.perIpHour,
    write: (store, value) => {
      store.perIpHour.b = value;
    },
  },
  {
    bound: MODEL_LIMITS.perIpMinute,
    write: (store, value) => {
      store.perIpMinute.a = value;
    },
  },
  {
    bound: MODEL_LIMITS.perIpMinute,
    write: (store, value) => {
      store.perIpMinute.b = value;
    },
  },
];

describe("gateStoresEqual", () => {
  test("treats identical counters as equal and any single counter change as different", () => {
    expect(gateStoresEqual(emptyGateStore(), emptyGateStore())).toBe(true);

    for (const field of STORE_FIELDS) {
      const changed = emptyGateStore();
      field.write(changed, 1);

      expect(gateStoresEqual(emptyGateStore(), changed)).toBe(false);
    }
  });
});

describe("gateStoreWithinBound", () => {
  test("allows each window at limit plus one and rejects limit plus two", () => {
    expect(gateStoreWithinBound(emptyGateStore())).toBe(true);

    for (const field of STORE_FIELDS) {
      const atBound = emptyGateStore();
      field.write(atBound, field.bound + 1);
      expect(gateStoreWithinBound(atBound)).toBe(true);

      const overBound = emptyGateStore();
      field.write(overBound, field.bound + 2);
      expect(gateStoreWithinBound(overBound)).toBe(false);
    }
  });
});

describe("earlyRejectLeavesStore", () => {
  test("requires 403, 413, and 415 to leave every counter unchanged", () => {
    const before = emptyGateStore();
    const counted = emptyGateStore();
    counted.perIpMinute.a = 1;

    for (const status of [403, 413, 415] as const) {
      expect(earlyRejectLeavesStore(status, before, emptyGateStore())).toBe(true);
      expect(earlyRejectLeavesStore(status, before, counted)).toBe(false);
    }

    expect(earlyRejectLeavesStore(200, before, counted)).toBe(true);
    expect(earlyRejectLeavesStore(429, before, counted)).toBe(true);
    expect(earlyRejectLeavesStore("none", before, counted)).toBe(true);
  });
});

describe("perIpRejectLeavesGlobal", () => {
  test("ignores non-429 results and global 429s that did not overflow a per-IP window", () => {
    const before = emptyGateStore();
    const after = emptyGateStore();
    after.globalMinute = 1;

    expect(perIpRejectLeavesGlobal(200, "a", before, after)).toBe(true);
    expect(perIpRejectLeavesGlobal(429, "a", before, after)).toBe(true);

    const overflowed = emptyGateStore();
    overflowed.perIpMinute.a = MODEL_LIMITS.perIpMinute + 1;
    overflowed.globalMinute = 1;
    expect(perIpRejectLeavesGlobal(200, "a", before, overflowed)).toBe(true);
  });

  test("rejects a per-IP 429 that moved any global window", () => {
    for (const ip of ["a", "b"] as const satisfies GateIp[]) {
      for (const overflow of [
        (store: GateStore) => {
          store.perIpMinute[ip] = MODEL_LIMITS.perIpMinute + 1;
        },
        (store: GateStore) => {
          store.perIpHour[ip] = MODEL_LIMITS.perIpHour + 1;
        },
        (store: GateStore) => {
          store.perIpDay[ip] = MODEL_LIMITS.perIpDay + 1;
        },
      ]) {
        const before = emptyGateStore();
        const unchanged = emptyGateStore();
        overflow(unchanged);
        expect(perIpRejectLeavesGlobal(429, ip, before, unchanged)).toBe(true);

        for (const touchGlobal of [
          (store: GateStore) => {
            store.globalMinute = 1;
          },
          (store: GateStore) => {
            store.globalHour = 1;
          },
          (store: GateStore) => {
            store.globalDay = 1;
          },
        ]) {
          const touched = emptyGateStore();
          overflow(touched);
          touchGlobal(touched);
          expect(perIpRejectLeavesGlobal(429, ip, before, touched)).toBe(false);
        }
      }
    }
  });

  test("does not treat a per-IP counter sitting on its limit as a reject", () => {
    const before = emptyGateStore();
    const atLimit = emptyGateStore();
    atLimit.perIpMinute.a = MODEL_LIMITS.perIpMinute;
    atLimit.perIpHour.a = MODEL_LIMITS.perIpHour;
    atLimit.perIpDay.a = MODEL_LIMITS.perIpDay;
    atLimit.globalMinute = 1;

    expect(perIpRejectLeavesGlobal(429, "a", before, atLimit)).toBe(true);
  });

  test("records a double increment past the bound and drops a further single hit", () => {
    const atOvershoot = emptyGateStore();
    atOvershoot.perIpMinute.a = MODEL_LIMITS.perIpMinute + 1;
    const further = emptyGateStore();
    further.perIpMinute.a = MODEL_LIMITS.perIpMinute + 2;
    const jumped = emptyGateStore();
    jumped.perIpMinute.a = MODEL_LIMITS.perIpMinute + 2;

    expect(recordGateStep(emptyGateStore(), atOvershoot)).toBe(true);
    expect(recordGateStep(atOvershoot, further)).toBe(false);
    expect(recordGateStep(emptyGateStore(), jumped)).toBe(true);
  });
});
