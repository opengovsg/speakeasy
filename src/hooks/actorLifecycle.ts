export type ActorPhase = "active" | "stopped";

export const startActorPhase = (): ActorPhase => "active";

export const stopActorPhase = (): ActorPhase => "stopped";

export const remountActor = (_phase: ActorPhase): ActorPhase => startActorPhase();

export const actorAcceptsEvents = (phase: ActorPhase): boolean => phase === "active";
