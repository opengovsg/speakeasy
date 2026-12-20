import { useCallback, useEffect, useRef, useState } from "react";
import { createActor } from "xstate";
import type { Actor, AnyActorLogic, EventFromLogic } from "xstate";

import { actorAcceptsEvents, remountActor, stopActorPhase } from "./actorLifecycle";

const startActor = <TLogic extends AnyActorLogic>(
  logic: TLogic,
  boot?: (actor: Actor<TLogic>) => void
) => {
  const started = createActor(logic);
  started.start();
  boot?.(started);

  return started;
};

export function useActor<TLogic extends AnyActorLogic>(
  logic: TLogic,
  boot?: (actor: Actor<TLogic>) => void
) {
  // oxlint-disable-next-line react/hook-use-state
  const [actor] = useState(() => startActor(logic, boot));
  const phase = useRef<"active" | "stopped">("active");

  const [snapshot, setSnapshot] = useState(() => actor.getSnapshot());

  useEffect(() => {
    actor.start();
    phase.current = remountActor(phase.current);

    return () => {
      actor.stop();
      phase.current = stopActorPhase();
    };
  }, [actor]);

  const send = useCallback(
    (event: EventFromLogic<TLogic>) => {
      if (!actorAcceptsEvents(phase.current)) {
        return;
      }

      actor.send(event);
      setSnapshot(actor.getSnapshot());
    },
    [actor]
  );

  return { send, snapshot };
}
