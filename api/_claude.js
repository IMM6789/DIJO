// Shared helpers for DIJO's server functions. The Anthropic API key stays here,
// on the server; the browser only ever talks to /api/tag and /api/chef.
import Anthropic from "@anthropic-ai/sdk";

let client = null; // created on first use; reads ANTHROPIC_API_KEY from the environment
const MODEL = process.env.DIJO_MODEL || "claude-opus-5-5";

/** Checks method, tester access code and server setup. Returns false (and replies) if the request must stop. */
export function guard(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return false;
  }
  const code = process.env.DIJO_ACCESS_CODE;
  if (code && req.headers["x-dijo-code"] !== code) {
    res.status(401).json({ error: "access_code" });
    return false;
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    res.status(503).json({ error: "not_configured" });
    return false;
  }
  return true;
}

/** Sends one request to Claude and returns the JSON object that matches `schema`. */
export async function askJSON(content, schema, maxTokens = 8000) {
  client ??= new Anthropic();
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    // If a safety classifier declines, the API retries on Anthropic's recommended fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") {
    const err = new Error("refused");
    err.code = "refused";
    throw err;
  }
  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");
  return JSON.parse(text);
}

/** Maps an error to a short code the app understands. */
export function fail(res, error) {
  if (error && error.code === "refused") return res.status(422).json({ error: "refused" });
  if (error instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "rate_limited" });
  if (error instanceof Anthropic.AuthenticationError) return res.status(503).json({ error: "not_configured" });
  if (error instanceof Anthropic.BadRequestError) return res.status(400).json({ error: "bad_input" });
  console.error(error);
  return res.status(500).json({ error: "server" });
}

export const clip = (value, max) => String(value ?? "").slice(0, max);
