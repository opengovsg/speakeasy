import { afterEach, describe, expect, test } from "bun:test";

import { GeoAccessApiError } from "../lib/apiErrors";
import { GEO_403_TROUBLESHOOT_PATH_HEADER } from "../lib/geoForbiddenResponseHeaders";
import { generateImprovedText } from "./useGenerateImproved";

const htmlText = "<p>Please shorten this sentence for the test.</p>";
const originalFetch = globalThis.fetch;

const stubFetch = (response: Response | Promise<Response>) => {
  globalThis.fetch = Object.assign(async () => await response, {
    preconnect: originalFetch.preconnect,
  });
};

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
});
