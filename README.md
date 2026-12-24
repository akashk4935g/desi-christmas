# 🎄 A Very Desi Christmas

An interactive, fully animated desi-Christmas experience — six chapters of festive chaos with a live meme studio and your own 9:16 animated Christmas reel maker.

Hand-coded with vanilla HTML, CSS and JavaScript. **No frameworks, no CDN, no build step.** The front-end has zero dependencies; the shared live wish wall runs on one small Netlify Function + Netlify Blobs (that's all `package.json` is for).

**🔗 Live:** https://desi-christmas.netlify.app/ · **Mirror:** https://akashk4935g.github.io/desi-christmas/

## ✨ What's inside

| Chapter | What happens |
| --- | --- |
| Hero | Santa's auto-rickshaw sleigh, string lights, moon, snow, parallax hills and a lit village |
| 01 · Nice List Scanner | Radar scan → animated karma report with rank, score bars, confetti and WhatsApp share |
| 02 · Family Poll | Vote on the great desi Christmas question, watch the bars and group chat react |
| 03 · Santa's Chai Break | Animated chai tapri with steaming kettle, swinging kandil, Santa and a passing auto |
| 04 · Roast & Compliment Box | Drop a roast, compliment or wish — stored in Netlify Blobs and shown live to every visitor on the Wish Wall |
| 05 · Kandil & Meme Studio | Live animated canvas memes in 3 templates with custom punchline and glow — PNG + WhatsApp share |
| 06 · Grand Finale Reel | 9:16 animated story in Delhi Fog / Mumbai Neon / Kashmir Snow — PNG card, 6-second video reel recording, WhatsApp share |

Plus a synthesised lo-fi "Jingle Bells" (Web Audio), a note from the creator and share buttons throughout.

## 🚀 Run it

Double-click `index.html`.

Everything works directly from `file://` — the reel recorder works best in Chrome, Edge or Firefox. From `file://` (or whenever the API is unreachable) wishes are saved in `localStorage` on that device.

## 💌 Live Wish Wall (Netlify Function + Blobs)

Chapter 4 stores notes so everyone sees the same wall across visits and devices:

- **API:** `netlify/functions/wishes.mjs` → `GET /api/wishes` (newest first) and `POST /api/wishes` (`{ from, text }`).
- **Storage:** Netlify Blobs store `desi-christmas-wishes` (strong consistency, keyed `wish:<timestamp>:<id>`, auto-pruned to the newest 240 notes).
- **Guards:** validation (3–170 chars text, 26 chars name), link blocking, 5-second per-IP throttle, JSON-only body, escaped output on the client.
- **No setup needed on Netlify:** once the site is linked to this repo, Netlify installs `@netlify/blobs`, bundles the function from `netlify/functions/` and provisions the Blobs store automatically. `netlify.toml` only pins the functions directory.
- **Fallback:** if `/api/wishes` isn't deployed yet (or is unreachable), the page quietly saves notes in `localStorage` and says "Local wall" in the status line instead of breaking.

## 🧑‍💻 Creator

**Akash Kumar Singh**

- LinkedIn: [akash-kumar-singh-49a762386](https://www.linkedin.com/in/akash-kumar-singh-49a762386/)
- Instagram: [@\_\_akash\_\_4737\_\_](https://www.instagram.com/__akash__4737__/)

If this made you smile, share it with your friends, relatives and circles. 💛
