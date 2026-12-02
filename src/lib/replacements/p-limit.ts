export function pLimit(concurrency: number) {
  let active = 0;
  const waiting: (() => void)[] = [];

  const acquire = async () => {
    if (active < concurrency) {
      active += 1;

      return;
    }

    const gate = Promise.withResolvers<undefined>();
    waiting.push(gate.resolve);
    await gate.promise;
  };

  const release = () => {
    const resume = waiting.shift();

    if (resume) {
      resume();

      return;
    }

    active -= 1;
  };

  return async <T>(fn: () => Promise<T>): Promise<T> => {
    await acquire();

    try {
      return await fn();
    } finally {
      release();
    }
  };
}
