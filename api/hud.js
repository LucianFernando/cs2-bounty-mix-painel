import { Redis } from "@upstash/redis";

const HUD_KEY = "cs2-bounty-hud";
const EMPTY_STATE = {
  type: "ranking-update",
  ranking: [],
  players: [],
  tournamentName: "",
  updatedAt: 0,
};

function createRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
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
  return null;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  const redis = createRedis();
  if (!redis) {
    res.status(503).json({
      ok: false,
      error: "HUD_SYNC_NOT_CONFIGURED",
      message: "Conecte Upstash Redis ao projeto na Vercel (Storage).",
    });
    return;
  }

  try {
    if (req.method === "GET") {
      const state = await redis.get(HUD_KEY);
      res.status(200).json(state ?? EMPTY_STATE);
      return;
    }

    if (req.method === "POST") {
      const payload = await readJsonBody(req);
      if (!payload || typeof payload !== "object") {
        res.status(400).json({ ok: false, error: "INVALID_PAYLOAD" });
        return;
      }
      await redis.set(HUD_KEY, payload);
      res.status(200).json({ ok: true, updatedAt: payload.updatedAt ?? Date.now() });
      return;
    }

    res.status(405).json({ ok: false, error: "METHOD_NOT_ALLOWED" });
  } catch (error) {
    res.status(500).json({
      ok: false,
      error: "HUD_SYNC_FAILED",
      message: error instanceof Error ? error.message : "unknown_error",
    });
  }
}
