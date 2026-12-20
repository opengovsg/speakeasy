import { Result, Schema } from "effect";
import type { Context } from "hono";

interface JsonRecord {
  readonly [key: string]: JsonValue;
}

type JsonValue = string | number | boolean | null | readonly JsonValue[] | JsonRecord;

interface NodeIncoming {
  readonly body?: JsonValue;
}

const honoNodeEnvSchema = Schema.Struct({
  incoming: Schema.optionalKey(Schema.Unknown),
});

function isHonoNodeEnv(value: unknown): value is { readonly incoming?: NodeIncoming } {
  return Result.isSuccess(Schema.decodeUnknownResult(honoNodeEnvSchema)(value));
}

function bodyFromNodeIncoming(body: JsonValue | undefined): string | null {
  if (body === undefined || body === null) {
    return null;
  }

  const asString = Schema.decodeUnknownResult(Schema.String)(body);

  if (Result.isSuccess(asString)) {
    return asString.success;
  }

  return JSON.stringify(body);
}

export async function readRequestBodyText(c: Context): Promise<string> {
  // Read raw body text first to validate actual size (defense against spoofed Content-Length)
  let rawText = await c.req.text();

  // Fallback: when Vercel Node helpers are enabled they consume the stream and set req.body;
  // adapter then sees empty body.
  const trimmed = rawText.trim();

  if (trimmed.length === 0 && isHonoNodeEnv(c.env)) {
    const fallback = bodyFromNodeIncoming(c.env.incoming?.body);

    if (fallback !== null) {
      rawText = fallback;
    }
  }

  return rawText;
}
