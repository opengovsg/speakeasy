import { describe, expect, test } from "bun:test";

import { createTestModel } from "@xstate/graph";
import { createActor } from "xstate";

import { copyMachine, dialogMachine, presenceMachine } from "./uiMachine";

const cover = (label: string, machine: typeof presenceMachine, pathCount: number) => {
  describe(`${label} model`, () => {
    const paths = createTestModel(machine).getSimplePaths();

    test("covers every simple path", () => {
      expect(paths).toHaveLength(pathCount);
    });

    for (const path of paths) {
      test(path.description, () => {
        const actor = createActor(machine).start();

        try {
          for (const step of path.steps) {
            if (step.event.type !== "xstate.init") {
              actor.send(step.event);
            }

            expect(actor.getSnapshot().value).toEqual(step.state.value);
          }
        } finally {
          actor.stop();
        }
      });
    }
  });
};

cover("presenceMachine", presenceMachine, 4);

cover("dialogMachine", dialogMachine, 1);

cover("copyMachine", copyMachine, 1);
