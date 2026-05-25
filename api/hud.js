const HUD_KEY = "cs2-bounty-hud";
const EMPTY_STATE = {
  type: "ranking-update",
  ranking: [],
  players: [],
  tournamentName: "",
  updatedAt: 0,
};

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function redisGet(config) {
  const response = await fetch(`${config.url}/get/${HUD_KEY}`, {
    headers: { Authorization: `Bearer ${config.token}` },
  });
  if (!response.ok) throw new Error("redis_get_failed");
  const data = await response.json();
  if (!data.result) return EMPTY_STATE;
  try {
    return JSON.parse(data.result);
  } catch {
    return EMPTY_STATE;
  }
}

async function redisSet(config, payload) {
  const response = await fetch(`${config.url}/set/${HUD_KEY}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}` },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("redis_set_failed");
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  const redis = getRedisConfig();
  if (!redis) {
    res.status(503).json({
      ok: false,
      error: "HUD_SYNC_NOT_CONFIGURED",
      message: "Configure UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN na Vercel.",
    });
    return;
  }

  try {
    if (req.method === "GET") {
      const state = await redisGet(redis);
      res.status(200).json(state);
      return;
    }

    if (req.method === "POST") {
      const payload = await readJsonBody(req);
      if (!payload || typeof payload !== "object") {
        res.status(400).json({ ok: false, error: "INVALID_PAYLOAD" });
        return;
      }
      await redisSet(redis, payload);
      res.status(200).json({ ok: true });
      return;
    }

    res.status(405).json({ ok: false, error: "METHOD_NOT_ALLOWED" });
  } catch {
    res.status(500).json({ ok: false, error: "HUD_SYNC_FAILED" });
  }
}
