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

  useEffect(
    () => {
      actor.start();
      phase.current = remountActor(phase.current);

      return () => {
        actor.stop();
        phase.current = stopActorPhase();
      };
    },
    // Stryker disable next-line ArrayDeclaration: actor identity is stable for the hook lifetime
    [actor]
  );

  const send = useCallback(
    (event: EventFromLogic<TLogic>) => {
      // Stryker disable next-line ConditionalExpression,BlockStatement: a stopped XState actor already ignores send
      if (!actorAcceptsEvents(phase.current)) {
        return;
      }

      actor.send(event);
      setSnapshot(actor.getSnapshot());
    },
    // Stryker disable next-line ArrayDeclaration: actor identity is stable for the hook lifetime
    [actor]
  );

  return { send, snapshot };
}
