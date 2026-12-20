/**
 * Vercel serverless entry: Hono app for all `/api/*` routes (see vercel.json rewrite).
 * Includes health, CORS/origin checks, rate limits, and POST /generate-improved (with SG geo check).
 */
import { getRequestListener } from "@hono/node-server";
import { Cause, Effect } from "effect";
import { Hono } from "hono";

import { GuardrailBlockedError, runWithGuardrail } from "../src/lib/guardrailRunner.js";
import {
  GENERATE_FAILED,
  HttpError,
  prepareGenerateImprovedInput,
} from "./generateImprovedInput.js";
import { corsMiddleware, generateImprovedGuards, originGuard } from "./middleware.js";

const handle = (app: Hono) => getRequestListener(app.fetch);

const app = new Hono().basePath("/api");

app.use("*", originGuard);

app.use("*", corsMiddleware);

// Note: Origin validation is handled globally before CORS middleware

app.use("/generate-improved", ...generateImprovedGuards);

const GUARDRAIL_REJECTED =
  "Your text appears to contain instructions we can't process. Please submit only the content you want simplified.";

app.post("/generate-improved", async (c) => {
  const program = prepareGenerateImprovedInput(c).pipe(
    Effect.flatMap(({ fullRequest, plainText }) => runWithGuardrail(fullRequest, plainText)),
    Effect.map((result) => ({ body: result, status: 200 as const })),
    Effect.catchCause(
      (
        cause
      ): Effect.Effect<{
        readonly body: { readonly error: string };
        readonly status: 400 | 413 | 500;
      }> => {
        const error = Cause.squash(cause);

        if (error instanceof HttpError) {
          if (error.status === 500) {
            console.error("Error generating improved version:", error.cause ?? error);
          }

          return Effect.succeed({ body: { error: error.message }, status: error.status });
        }

        if (error instanceof GuardrailBlockedError) {
          return Effect.succeed({ body: { error: GUARDRAIL_REJECTED }, status: 400 });
        }

        console.error("Error generating improved version:", error);

        return Effect.succeed({ body: { error: GENERATE_FAILED }, status: 500 });
      }
    )
  );

  const result = await Effect.runPromise(program);

  return c.json(result.body, result.status);
});

// Health check endpoint
app.get("/health", (c) => c.json({ status: "ok", timestamp: new Date().toISOString() }));

export const config = {
  runtime: "nodejs",
};

export { app };

export default handle(app);
