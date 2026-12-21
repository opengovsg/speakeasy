import { applyGenerateGate, emptyGateStore } from "./generateGate";
import type { GateCountry, GateIp, GateStore } from "./generateGate";
import {
  earlyRejectLeavesStore,
  gateStoreWithinBound,
  perIpRejectLeavesGlobal,
  recordGateStep,
} from "./generateGateAssert";

let store: GateStore = emptyGateStore();
let previous: GateStore = emptyGateStore();
let lastIp: GateIp = "a";
let lastStatus: "none" | 200 | 403 | 413 | 415 | 429 = "none";

export const submit = (country: GateCountry, ip: GateIp, json: boolean, oversized: boolean) => {
  const result = applyGenerateGate(store, { country, ip, json, oversized });
  const { status, store: nextStore } = result;

  if (!recordGateStep(store, nextStore)) {
    return;
  }

  previous = store;
  store = nextStore;
  lastIp = ip;
  lastStatus = status;
};

export const countersStayBounded = () => gateStoreWithinBound(store);

export const earlyRejectsDoNotCount = () => earlyRejectLeavesStore(lastStatus, previous, store);

export const perIpRejectsSpareGlobalWindows = () =>
  perIpRejectLeavesGlobal(lastStatus, lastIp, previous, store);
