/* =========================================================
   A VERY DESI CHRISTMAS — Live Wish Wall API
   Netlify Function (v2) · route: /api/wishes
   Stores notes in Netlify Blobs (site-scoped, zero-config store)

   GET  /api/wishes?limit=120  -> { ok, notes: [...newest first], total }
   POST /api/wishes            -> { ok, note }  (body: { from, text })
   ========================================================= */
import { getStore } from "@netlify/blobs";

const STORE_NAME = "desi-christmas-wishes";
const KEY_PREFIX = "wish:";
const MAX_FROM = 26;
const MAX_TEXT = 170;
const MIN_TEXT = 3;
const DEFAULT_FROM = "Anonymous Santa";
const STAMPS = ["SECRET", "ROAST", "LOVE", "ROAST", "NICE", "ROAST"];
const MAX_STORED = 240; // oldest notes beyond this get pruned
const MAX_RETURN = 120; // max notes returned by one GET
const THROTTLE_MS = 5000; // one note per IP per 5s (best-effort, per warm instance)
const recentPosts = new Map();

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store"
};

function json(status, payload, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...JSON_HEADERS, ...headers }
  });
}

function clean(value, max) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function wishStore() {
  // Strong consistency so a freshly dropped note is there on the very next load.
  return getStore({ name: STORE_NAME, consistency: "strong" });
}

// Keys look like "wish:<13-digit timestamp>:<id>" -> plain sort() puts newest first.
function sortKeysDesc(keys) {
  return keys.slice().sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
}

async function fetchNotes(store, limit) {
  const { blobs } = await store.list({ prefix: KEY_PREFIX });
  const keys = sortKeysDesc(blobs.map((b) => b.key));
  const picked = keys.slice(0, limit);
  const loaded = await Promise.all(
    picked.map(async (key) => {
      try {
        const note = await store.get(key, { type: "json" });
        return note && typeof note.text === "string" ? note : null;
      } catch (err) {
        console.warn("wishes: could not read", key, err);
        return null;
      }
    })
  );
  return { notes: loaded.filter(Boolean), total: keys.length };
}

async function handleGet(url, store) {
  const rawLimit = Number(new URL(url).searchParams.get("limit"));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), MAX_RETURN) : 60;
  const { notes, total } = await fetchNotes(store, limit);
  return json(200, { ok: true, notes, total });
}

async function handlePost(req, context, store) {
  const contentType = (req.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return json(415, { ok: false, error: "Send JSON, please." });
  }

  const raw = await req.text();
  if (raw.length > 4000) {
    return json(413, { ok: false, error: "Arre, itna bada note? Thoda chhota karo. 😅" });
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch (err) {
    return json(400, { ok: false, error: "That note got crumpled in the post. Try again." });
  }
  if (!body || typeof body !== "object") {
    return json(400, { ok: false, error: "That note got crumpled in the post. Try again." });
  }

  const text = clean(body.text, MAX_TEXT + 1);
  if (text.length < MIN_TEXT) {
    return json(400, { ok: false, error: "Thoda toh likho! Roast bhi, compliment bhi. 😄" });
  }
  if (text.length > MAX_TEXT) {
    return json(400, { ok: false, error: `Thoda chhota karo — ${MAX_TEXT} letters max. ✂️` });
  }
  if (/https?:\/\/|www\./i.test(text) || /\b[a-z0-9-]+\.(com|net|org|in|io|xyz|ru|link|shop)\b/i.test(text)) {
    return json(400, { ok: false, error: "Links nahi chalenge — sirf pyaar, roast aur wishes. 😄" });
  }

  const from = clean(body.from, MAX_FROM + 1) || DEFAULT_FROM;
  if (from.length > MAX_FROM) {
    return json(400, { ok: false, error: `Naam thoda chhota karo — ${MAX_FROM} letters max.` });
  }

  // Best-effort per-IP throttle so nobody floods the wall.
  const ip = (context && context.ip) || "unknown";
  const now = Date.now();
  const last = recentPosts.get(ip) || 0;
  if (now - last < THROTTLE_MS) {
    return json(
      429,
      { ok: false, error: "Ek ke baad ek! Thoda ruk ke post karo. 😄" },
      { "retry-after": String(Math.ceil(THROTTLE_MS / 1000)) }
    );
  }
  recentPosts.set(ip, now);
  if (recentPosts.size > 500) {
    for (const [key, ts] of recentPosts) {
      if (now - ts > THROTTLE_MS * 4) recentPosts.delete(key);
    }
  }

  const stamp = STAMPS[(Math.random() * STAMPS.length) | 0];
  const note = {
    id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    from,
    text,
    stamp,
    createdAt: new Date(now).toISOString()
  };

  const key = `${KEY_PREFIX}${String(now).padStart(13, "0")}:${note.id}`;
  await store.setJSON(key, note);

  // Housekeeping: keep only the newest MAX_STORED notes (runs after the response when supported).
  const prune = (async () => {
    try {
      const { blobs } = await store.list({ prefix: KEY_PREFIX });
      if (blobs.length > MAX_STORED) {
        const old = sortKeysDesc(blobs.map((b) => b.key)).slice(MAX_STORED);
        await Promise.all(old.map((k) => store.delete(k)));
      }
    } catch (err) {
      console.warn("wishes: prune failed", err);
    }
  })();
  if (context && typeof context.waitUntil === "function") context.waitUntil(prune);
  else await prune;

  return json(201, { ok: true, note });
}

export default async (req, context) => {
  try {
    const store = wishStore();

    if (req.method === "GET") return await handleGet(req.url, store);
    if (req.method === "POST") return await handlePost(req, context, store);

    return json(405, { ok: false, error: "Method not allowed." }, { allow: "GET, POST" });
  } catch (err) {
    console.error("wishes function error:", err);
    return json(500, { ok: false, error: "The wish wall is taking a chai break. Try again in a moment. ☕" });
  }
};

export const config = {
  path: "/api/wishes"
};
