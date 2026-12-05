// API lưu kết quả luyện toán theo tên tài khoản (Netlify Functions + Netlify Blobs)
//   GET  /api/progress?name=TEN   -> { progress: {...} | null }
//   POST /api/progress            -> body { name, progress } : gộp với dữ liệu đã lưu, trả về { progress } đã gộp
// Dữ liệu nằm trong kho Blobs tên "Default", mỗi tên tài khoản là một mục.
// progress = { log: [ { id, ts, topic, tid, status, dur, c, w, d: [[đề, bé điền, đáp án], ...] } ], updated_at }
import { getStore } from "@netlify/blobs";

const STORE_NAME = "Default";
const MAX_NAME = 60;
const MAX_ENT = 300;
const MAX_BODY = 2000000; // ~2MB

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function normName(n) {
  return String(n == null ? "" : n).normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
}
function keyFor(norm) {
  return "acc:" + encodeURIComponent(norm);
}

function num(x) {
  return typeof x === "number" && Number.isFinite(x) ? x : 0;
}
function str(x, max) {
  return String(x == null ? "" : x).slice(0, max);
}
function cleanEntry(e) {
  if (!e || typeof e !== "object") return null;
  const id = str(e.id, 40);
  if (!/^[A-Za-z0-9_-]{4,40}$/.test(id)) return null;
  const d = [];
  if (Array.isArray(e.d)) {
    for (const x of e.d.slice(0, 80)) {
      if (Array.isArray(x)) d.push([str(x[0], 200), str(x[1], 100), str(x[2], 100)]);
    }
  }
  return {
    id,
    ts: num(e.ts),
    topic: str(e.topic, 120),
    tid: str(e.tid, 20),
    status: str(e.status, 80),
    dur: num(e.dur),
    c: num(e.c),
    w: num(e.w),
    d,
  };
}

// Mỗi lượt chơi có id riêng: gộp = hợp của 2 bên (không bao giờ mất lượt nào), giữ MAX_ENT lượt mới nhất.
function cleanLog(list) {
  const seen = new Set();
  const out = [];
  for (const raw of Array.isArray(list) ? list : []) {
    const e = cleanEntry(raw);
    if (!e || seen.has(e.id)) continue;
    seen.add(e.id);
    out.push(e);
  }
  out.sort((a, b) => a.ts - b.ts);
  return out.length > MAX_ENT ? out.slice(out.length - MAX_ENT) : out;
}
function cleanProgress(p) {
  return { log: cleanLog(p && p.log), updated_at: num(p && p.updated_at) };
}
function mergeProgress(a, b) {
  return {
    log: cleanLog([...((a && a.log) || []), ...((b && b.log) || [])]),
    updated_at: Math.max(num(a && a.updated_at), num(b && b.updated_at)),
  };
}

export default async (req) => {
  const store = getStore({ name: STORE_NAME, consistency: "strong" });

  try {
    if (req.method === "GET") {
      const name = normName(new URL(req.url).searchParams.get("name"));
      if (!name || name.length > MAX_NAME) return json({ error: "Tên tài khoản không hợp lệ" }, 400);
      const rec = await store.get(keyFor(name), { type: "json" });
      return json({ progress: rec && rec.progress ? rec.progress : null });
    }

    if (req.method === "POST") {
      const len = Number(req.headers.get("content-length") || 0);
      if (len > MAX_BODY) return json({ error: "Dữ liệu quá lớn" }, 413);
      const text = await req.text();
      if (text.length > MAX_BODY) return json({ error: "Dữ liệu quá lớn" }, 413);

      let body;
      try { body = JSON.parse(text); } catch (e) { return json({ error: "JSON không hợp lệ" }, 400); }

      const display = String((body && body.name) || "").replace(/\s+/g, " ").trim();
      const name = normName(display);
      if (!name || name.length > MAX_NAME) return json({ error: "Tên tài khoản không hợp lệ" }, 400);

      const incoming = cleanProgress(body && body.progress);
      const key = keyFor(name);
      const rec = await store.get(key, { type: "json" });
      const merged = rec && rec.progress ? mergeProgress(cleanProgress(rec.progress), incoming) : incoming;

      await store.setJSON(key, { name: display, progress: merged, updated_at: Date.now() });
      return json({ progress: merged });
    }

    return json({ error: "Method not allowed" }, 405);
  } catch (e) {
    return json({ error: "Lỗi máy chủ: " + (e && e.message ? e.message : "unknown") }, 500);
  }
};

export const config = { path: "/api/progress" };
