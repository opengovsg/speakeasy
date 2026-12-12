import { useCallback, useEffect, useState } from "react";
import { createActor } from "xstate";
import type { Actor, AnyActorLogic, EventFromLogic } from "xstate";

export function useActor<TLogic extends AnyActorLogic>(
  logic: TLogic,
  boot?: (actor: Actor<TLogic>) => void
) {
  const [actor, setActor] = useState(() => {
    const started = createActor(logic);
    started.start();
    boot?.(started);

    return started;
  });

  // oxlint-disable-next-line typescript/no-meaningless-void-operator
  void setActor;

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
