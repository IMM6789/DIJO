// Vercel serverless function: builds the prompt server-side and calls the Anthropic API.
// The API key lives in the ANTHROPIC_API_KEY environment variable, never in the browser.

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
const UNITS = ['count', 'g', 'kg', 'ml', 'l'];
const clean = (v, n) => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim().slice(0, n);

function fmt(it) {
  if (it.qty == null) return it.name;
  return it.name + ' (' + it.qty + (it.unit === 'count' ? '' : ' ' + it.unit) + ')';
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST only' });
  }
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(500).json({ error: 'Server is missing ANTHROPIC_API_KEY' });

  const b = req.body || {};
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map((i) => {
    const q = Number(i && i.qty);
    return {
      name: clean(i && i.name, 60),
      qty: Number.isFinite(q) && q > 0 && q < 1e6 ? q : null,
      unit: UNITS.includes(i && i.unit) ? i.unit : 'g',
    };
  }).filter((i) => i.name);
  if (!items.length) return res.status(400).json({ error: 'Add at least one ingredient' });

  const prompt =
    'You are a practical home-cook assistant. Design ONE meal using mainly these ingredients the person already has (with the amounts on hand, where given): ' +
    items.map(fmt).join(', ') + '.\n' +
    'Meal type: ' + clean(b.meal, 20) + '. Servings: ' + clean(b.servings, 3) +
    '. Time available: ' + clean(b.time, 20) + '. Dietary needs: ' + (clean(b.diet, 80) || 'none') + '.\n' +
    'You need not use every ingredient. Only assume basic pantry staples (oil, salt, pepper, water, common spices) and list any beyond the given ingredients under also_needed. ' +
    'Respect dietary needs strictly. Never use more of an ingredient than the amount on hand, and size the recipe to the servings requested; ' +
    'if the amounts on hand cannot cover the servings, reduce what you use and say so in the tip. Include quantities.\n' +
    'Reply with ONLY a JSON object, no markdown: {"name":string,"description":string (one sentence),"time":string,"servings":number,"uses":[string with quantity],"also_needed":[string],"steps":[string],"tip":string}';

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 1200, messages: [{ role: 'user', content: prompt }] }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: (data && data.error && data.error.message) || 'Anthropic API error' });
    const text = (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
    const meal = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    return res.status(200).json(meal);
  } catch (e) {
    return res.status(500).json({ error: 'Could not generate a meal. Try again.' });
  }
};
