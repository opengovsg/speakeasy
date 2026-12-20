import { afterEach, describe, expect, test } from "bun:test";

import { GeoAccessApiError } from "../lib/apiErrors";
import { GEO_403_TROUBLESHOOT_PATH_HEADER } from "../lib/geoForbiddenResponseHeaders";
import { calculateGradeLevel } from "../lib/gradeLevel";
import { extractPlainText } from "../lib/htmlUtils";
import { generateImprovedText } from "./useGenerateImproved";

const htmlText = "<p>Please shorten this sentence for the test.</p>";
const originalFetch = globalThis.fetch;

const stubFetch = (response: Response | Promise<Response>) => {
  globalThis.fetch = Object.assign(async () => await response, {
    preconnect: originalFetch.preconnect,
  });
};

const DEFAULT_MESSAGE = "Something went wrong. Please try again.";

const rejected = async (response: Response | Promise<Response>) => {
  stubFetch(response);

  try {
    await generateImprovedText({ htmlText });
  } catch (error) {
    return error;
  }

  throw new Error("expected generateImprovedText to reject");
};

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("generateImprovedText", () => {
  test("names an unreadable success body SchemaError", async () => {
    const error = await rejected(new Response("not json", { status: 200 }));

    expect(error).toMatchObject({ name: "SchemaError" });
  });

  test("keeps the status and message from a 400 response", async () => {
    const error = await rejected(Response.json({ error: "too long" }, { status: 400 }));

    expect(error).toMatchObject({ message: "too long", status: 400 });
  });

  test("keeps a geo 403 as GeoAccessApiError", async () => {
    const error = await rejected(
      Response.json(
        { error: "Singapore only" },
        {
          headers: { [GEO_403_TROUBLESHOOT_PATH_HEADER]: "/geo-access-help?country=US" },
          status: 403,
        }
      )
    );

    expect(error).toBeInstanceOf(GeoAccessApiError);
    expect(error).toMatchObject({ troubleshootPath: "/geo-access-help?country=US" });
  });

  test("names a cancelled fetch AbortError", async () => {
    const abortError = new Error("aborted");
    abortError.name = "AbortError";

    const error = await rejected(Promise.reject(abortError));

    expect(error).toMatchObject({ name: "AbortError" });
  });

  test("posts the request as JSON and returns the parsed rewrite", async () => {
    const calls: [RequestInfo | URL, RequestInit | undefined][] = [];

    globalThis.fetch = Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push([input, init]);

        return await Promise.resolve(
          Response.json({
            changesMade: ["simpler_words"],
            improvedText: "<p>Cut this line.</p>",
            replacements: [{ original: "utilise", replacement: "use", type: "jargon" }],
          })
        );
      },
      { preconnect: originalFetch.preconnect }
    );

    const controller = new AbortController();
    const result = await generateImprovedText({ htmlText }, controller.signal);

    expect(calls).toHaveLength(1);

    const [url, init] = calls[0] ?? [];

    expect(url).toBe("/api/generate-improved");
    expect(init).toEqual({
      body: JSON.stringify({ htmlText }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
      signal: controller.signal,
    });
    expect(result).toEqual({
      achievedGradeLevel: calculateGradeLevel(extractPlainText("<p>Cut this line.</p>")),
      changesMade: ["simpler_words"],
      improvedText: "<p>Cut this line.</p>",
      replacements: [{ original: "utilise", replacement: "use", type: "jargon" }],
    });
  });

  test("names a success body with the wrong shape SchemaError", async () => {
    const error = await rejected(Response.json({ improvedText: 1 }));

    expect(error).toMatchObject({
      message: "The improved text could not be read.",
      name: "SchemaError",
    });
  });

  test("tags API failures GenerateImprovedFailure", async () => {
    const error = await rejected(Response.json({ error: "too long" }, { status: 400 }));

    expect(error).toMatchObject({ _tag: "GenerateImprovedFailure" });
  });

  test("trims the API error message", async () => {
    const error = await rejected(Response.json({ error: "  too long  " }, { status: 400 }));

    expect(error).toMatchObject({ message: "too long" });
  });

  test.each([
    ["a non-JSON body", new Response("oops", { status: 500 })],
    ["a body without error", Response.json({}, { status: 500 })],
    ["a blank error", Response.json({ error: "   " }, { status: 500 })],
    ["a non-string error", Response.json({ error: 42 }, { status: 500 })],
  ])("falls back to the default message for %s", async (_label, response) => {
    const error = await rejected(response);

    expect(error).toMatchObject({ message: DEFAULT_MESSAGE, status: 500 });
  });

  test.each([
    ["a 403 without a troubleshoot header", 403, undefined],
    ["a 403 with an empty troubleshoot header", 403, ""],
    ["a non-403 with a troubleshoot header", 400, "/geo-access-help?country=US"],
  ])("does not treat %s as a geo error", async (_label, status, path) => {
    const error = await rejected(
      Response.json(
        { error: "nope" },
        {
          headers: path === undefined ? {} : { [GEO_403_TROUBLESHOOT_PATH_HEADER]: path },
          status,
        }
      )
    );

    expect(error).not.toBeInstanceOf(GeoAccessApiError);
    expect(error).toMatchObject({ message: "nope", status });
  });

  test("keeps the message and cause of an aborted fetch", async () => {
    const abortError = new Error("aborted");
    abortError.name = "AbortError";

    const error = await rejected(Promise.reject(abortError));

    expect(error).toMatchObject({ cause: abortError, message: "aborted", name: "AbortError" });
  });

  test("keeps the message of a network failure without calling it an abort", async () => {
    const networkError = new TypeError("Failed to fetch");

    const error = await rejected(Promise.reject(networkError));

    expect(error).toMatchObject({ cause: networkError, message: "Failed to fetch" });
    expect(error).not.toMatchObject({ name: "AbortError" });
  });

  test("uses the default message when fetch rejects with a non-Error", async () => {
    // oxlint-disable-next-line prefer-promise-reject-errors
    const error = await rejected(Promise.reject("offline"));

    expect(error).toMatchObject({ cause: "offline", message: DEFAULT_MESSAGE });
    expect(error).not.toMatchObject({ name: "AbortError" });
  });
});
