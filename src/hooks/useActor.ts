import { useCallback, useEffect, useState } from "react";
import { createActor } from "xstate";
import type { Actor, AnyActorLogic, EventFromLogic } from "xstate";

const startActor = <TLogic extends AnyActorLogic>(
  logic: TLogic,
  boot?: (actor: Actor<TLogic>) => void
) => {
  const started = createActor(logic);
  started.start();
  boot?.(started);

  return started;
};

const actorStopped = <TLogic extends AnyActorLogic>(actor: Actor<TLogic>) => {
  // SAFETY: XState actor snapshots always include a status field.
  const snapshot = actor.getSnapshot() as { status?: string };

  return snapshot.status === "stopped";
};

export function useActor<TLogic extends AnyActorLogic>(
  logic: TLogic,
  boot?: (actor: Actor<TLogic>) => void
) {
  // oxlint-disable-next-line react/hook-use-state
  const [actor, setActor] = useState(() => startActor(logic, boot));

  const [snapshot, setSnapshot] = useState(() => actor.getSnapshot());

  // Actor identity is owned by this effect. Re-running on actor changes would
  // stop the replacement instance that StrictMode just created.
  useEffect(() => {
    let current = actor;

    // XState v5 cannot restart a stopped actor. StrictMode cleanup stops the
    // first instance, so remount must create a fresh one.
    if (actorStopped(current)) {
      current = startActor(logic, boot);
      // oxlint-disable-next-line react/set-state-in-effect -- stopped actors cannot restart; remount must publish the replacement
      setActor(current);
      setSnapshot(current.getSnapshot());
    }

    return () => {
      current.stop();
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies, react-hooks/exhaustive-deps
  }, [logic]);

  const send = useCallback(
    (event: EventFromLogic<TLogic>) => {
      actor.send(event);
      setSnapshot(actor.getSnapshot());
    },
    [actor]
  );

  return { send, snapshot };
}
