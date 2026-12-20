import {
  actorAcceptsEvents,
  remountActor,
  startActorPhase,
  stopActorPhase,
} from "./actorLifecycle";
import type { ActorPhase } from "./actorLifecycle";

let phase: ActorPhase = startActorPhase();
let lastAction: "none" | "remount" | "send" | "stop" = "none";
let lastSendAccepted = false;
let lastSendPhase: ActorPhase = "active";

export const stop = () => {
  phase = stopActorPhase();
  lastAction = "stop";
};

export const remount = () => {
  phase = remountActor(phase);
  lastAction = "remount";
};

export const send = () => {
  lastSendPhase = phase;
  lastSendAccepted = actorAcceptsEvents(phase);
  lastAction = "send";
};

export const remountLeavesActorActive = () => lastAction !== "remount" || phase === "active";

export const sendHonorsPhase = () =>
  lastAction !== "send" || lastSendAccepted === (lastSendPhase === "active");

export const stoppedActorRejectsEvents = () => phase !== "stopped" || !actorAcceptsEvents(phase);
