import { useCallback, useEffect, useState } from "react";
import { createActor } from "xstate";
import type { Actor, AnyActorLogic, EventFromLogic } from "xstate";

export function useActor<TLogic extends AnyActorLogic>(
  logic: TLogic,
  boot?: (actor: Actor<TLogic>) => void
) {
  // oxlint-disable-next-line react/hook-use-state
  const [actor] = useState(() => {
    const started = createActor(logic);
    started.start();
    boot?.(started);

    return started;
  });

  const [snapshot, setSnapshot] = useState(() => actor.getSnapshot());

  useEffect(
    () => () => {
      actor.stop();
    },
    [actor]
  );

  const send = useCallback(
    (event: EventFromLogic<TLogic>) => {
      actor.send(event);
      setSnapshot(actor.getSnapshot());
    },
    [actor]
  );

  return { send, snapshot };
}
