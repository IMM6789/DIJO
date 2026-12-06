// POST /api/tag  { image: <base64 JPEG>, single?: boolean }  ->  { items: [{ name, days }] }
import { guard, askJSON, fail } from "./_claude.js";

const SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          days: { type: "integer" },
        },
        required: ["name", "days"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
};

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  const image = req.body && req.body.image;
  if (typeof image !== "string" || image.length < 100 || image.length > 3_000_000 || !/^[A-Za-z0-9+/=]+$/.test(image)) {
    return res.status(400).json({ error: "bad_input" });
  }
  const ask = req.body.single
    ? "This photo shows one grocery item someone is thinking of buying. Name it."
    : "This photo shows groceries. List every distinct food item you can see.";
  try {
    const result = await askJSON([
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
      {
        type: "text",
        text: `${ask} Use short, everyday names such as "Baby spinach" or "Greek yogurt", one entry per kind of food. For each, estimate how many days it keeps from today if stored the usual way. Ignore anything that is not food.`,
      },
    ], SCHEMA, 4000);
    res.status(200).json({ items: (result.items || []).slice(0, 40) });
  } catch (error) {
    fail(res, error);
  }
}
