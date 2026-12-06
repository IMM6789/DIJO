# DIJO

DIJO turns what is already in your kitchen into meal ideas. Snap your groceries, and it suggests three meals for today based on the occasion, the local weather, what is about to expire and what you like. It also shows which ingredients pair well, whether something is worth buying, where your kitchen falls short, what to clear out, and what you actually cook.

This is the MVP: an installable web app (PWA) with a small server for the AI features.

## What's in the repo

| Path | What it is |
|---|---|
| `index.html` | The whole app: views, meal engine, recipe library, local storage |
| `api/tag.js` | Photo of groceries to a list of foods with shelf life (Claude) |
| `api/chef.js` | Fresh meal ideas from your kitchen (Claude) |
| `api/_claude.js` | Shared Claude call, access-code check, error mapping |
| `sw.js`, `manifest.webmanifest`, `icons/` | Install to home screen and open offline |

- **Data** stays in each tester's browser (localStorage). Settings has Download backup and Restore backup.
- **Weather** comes from [Open-Meteo](https://open-meteo.com) (free, no key) after the tester taps "Use my local weather".
- **AI** runs only on the server, so the API key never reaches a browser. The model is `claude-opus-5-5`, with low effort and Anthropic's server-side refusal fallback turned on. Set `DIJO_MODEL` to change it.

## Deploy on Vercel

1. In Vercel, choose **Add New → Project**, and import this repository. Leave the framework preset as **Other**, with no build command.
2. Under **Environment Variables** add:
   - `ANTHROPIC_API_KEY`: your key from the [Claude Console](https://platform.claude.com/settings/keys).
   - `DIJO_ACCESS_CODE`: any word you choose. Testers type it once in Settings. Without it, anyone with the link can spend your API credit.
3. Click **Deploy**. Every push to `main` deploys again.

## Run it locally

```bash
npm install
npx vercel dev      # serves the app and /api on http://localhost:3000
```

Put `ANTHROPIC_API_KEY` (and optionally `DIJO_ACCESS_CODE`) in `.env.local`. It is ignored by git.

## Testing on a phone

Open the deployed link. On Android, tap **Install app** at the top. On iPhone, tap **Share** in Safari, then **Add to Home Screen**.
