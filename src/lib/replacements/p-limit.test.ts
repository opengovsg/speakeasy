import { describe, expect, test } from "bun:test";

import { pLimit } from "./p-limit";

describe("pLimit", () => {
  test("runs at most the given number of jobs at once", async () => {
    const limit = pLimit(2);
    let active = 0;
    let max = 0;

    const job = async () => {
      await limit(async () => {
        active += 1;
        max = Math.max(max, active);
        await Bun.sleep(20);
        active -= 1;
      });
    };

    await Promise.all([job(), job(), job(), job()]);
    expect(max).toBe(2);

    let ranAfterIdle = false;
    await limit(async () => {
      ranAfterIdle = true;
      await Bun.sleep(0);
    });
    expect(ranAfterIdle).toBe(true);
  }, 1000);
});
