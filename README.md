# What's in the kitchen? – AI meal planner

Add the ingredients you have (with amounts) and get a meal designed around them.

## Files
- `index.html` – the app (front end)
- `api/meal.js` – small serverless function that calls the Anthropic API. Must stay in the `api/` folder.

## Deploy (free, about 5 minutes)
1. Upload these files to a GitHub repo (keep `meal.js` inside an `api` folder).
2. Go to [vercel.com](https://vercel.com), sign in with GitHub, click **Add New → Project**, and import the repo. Leave all build settings as they are.
3. Before deploying, open **Environment Variables** and add `ANTHROPIC_API_KEY` with a key from [console.anthropic.com](https://console.anthropic.com).
4. Click **Deploy**. Vercel gives you a live link.

Optional: set `ANTHROPIC_MODEL` as an environment variable to change the model (default `claude-sonnet-5-5`).

## Notes
- GitHub Pages alone won't work: the page would need your API key in the browser, where anyone can steal it. The `api/meal.js` function keeps the key on the server.
- Anyone with your link can use the app on your API credits. Set a monthly spend limit in the Anthropic Console.
