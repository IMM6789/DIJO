// POST /api/chef  { occasion, weather, taste, inventory: [{ name, daysLeft, note }], recent: [name] }  ->  { meals: [...] }
import { guard, askJSON, fail, clip } from "./_claude.js";

const SCHEMA = {
  type: "object",
  properties: {
    meals: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          minutes: { type: "integer" },
          cuisine: { type: "string" },
          uses: { type: "array", items: { type: "string" } },
          extras: { type: "array", items: { type: "string" } },
          why: { type: "string" },
          steps: { type: "array", items: { type: "string" } },
        },
        required: ["title", "minutes", "cuisine", "uses", "extras", "why", "steps"],
        additionalProperties: false,
      },
    },
  },
  required: ["meals"],
  additionalProperties: false,
};

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  const b = req.body || {};
  const inventory = Array.isArray(b.inventory) ? b.inventory.slice(0, 200) : [];
  if (!inventory.length) return res.status(400).json({ error: "bad_input" });
  const lines = inventory
    .map((i) => {
      const days = Number(i.daysLeft);
      const soon = Number.isFinite(days) && days <= 2 ? ` (use within ${Math.max(0, days)} days)` : "";
      const note = i.note ? ` [note: ${clip(i.note, 120)}]` : "";
      return `- ${clip(i.name, 80)}${soon}${note}`;
    })
    .join("\n");
  const recent = (Array.isArray(b.recent) ? b.recent.slice(0, 10) : []).map((r) => clip(r, 80)).join(", ");
  const prompt = `You are DIJO, a home-cooking assistant. Suggest 3 different ${clip(b.occasion, 30) || "dinner"} meals for a ${clip(b.weather, 20) || "mild"} day.

Use mainly what is in this kitchen:
${lines}

Rules:
- Put items that expire soon to use first. Respect each item's note (for example, something saved for a particular occasion).
- "uses" lists the exact item names from the kitchen list that the meal uses.
- "extras" lists at most 2 small things to buy; leave it empty when nothing is needed. Assume salt, pepper, oil and water are on hand.
- Avoid repeating these recent meals: ${recent || "none"}.
- The cook describes their taste as: "${clip(b.taste, 400)}".
- "why" is one short sentence on why this meal fits today. "steps" has 3 to 5 short steps.`;
  try {
    const result = await askJSON(prompt, SCHEMA);
    res.status(200).json({ meals: (result.meals || []).slice(0, 3) });
  } catch (error) {
    fail(res, error);
  }
}
