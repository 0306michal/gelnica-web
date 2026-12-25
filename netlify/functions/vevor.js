import { getStore } from "@netlify/blobs";

const STORE_NAME = "vevor-weather";
const RECORD_KEY = "IGELNI24_latest";

function numOrNull(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Token"
    }
  });
}

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Token"
      }
    });
  }

  const store = getStore({ name: STORE_NAME, consistency: "strong" });

  if (req.method === "GET") {
    const saved = await store.get(RECORD_KEY, { type: "json" });
    return json(200, saved || { stationId: "IGELNI24", updatedAt: null });
  }

  if (req.method === "POST") {
    const expectedToken = process.env.VEVOR_TOKEN || "";
    const authHeader = req.headers.get("authorization") || "";
    const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const headerToken = req.headers.get("x-token") || "";

    let body = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const token = body.token || headerToken || bearer;
    if (!expectedToken || token !== expectedToken) {
      return json(401, { ok: false, error: "unauthorized" });
    }

    const payload = {
      stationId: String(body.stationId || "IGELNI24"),
      source: "netlify-blobs",
      updatedAt: new Date().toISOString(),
      temp: numOrNull(body.temp),
      humidity: numOrNull(body.humidity),
      pressureHpa: numOrNull(body.pressureHpa),
      windKmh: numOrNull(body.windKmh),
      gustKmh: numOrNull(body.gustKmh),
      windDir: numOrNull(body.windDir),
      precipRate: numOrNull(body.precipRate) ?? 0,
      precipMm: numOrNull(body.precipMm),
      dewPoint: numOrNull(body.dewPoint),
      feelsLike: numOrNull(body.feelsLike),
      uv: numOrNull(body.uv),
      solarWm2: numOrNull(body.solarWm2),
      indoorTemp: numOrNull(body.indoorTemp),
      indoorHumidity: numOrNull(body.indoorHumidity)
    };

    await store.setJSON(RECORD_KEY, payload);
    return json(200, { ok: true, updatedAt: payload.updatedAt });
  }

  return json(405, { ok: false, error: "method_not_allowed" });
};
