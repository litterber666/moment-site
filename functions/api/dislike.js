// /api/dislike —— 踩的查询与切换
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const json = (data, status = 200) => Response.json(data, { status, headers: CORS });

// GET /api/dislike?moment_id=1&nickname=xxx  -> { count, hasDisliked }
export async function onRequestGet({ env, request }) {
  const url = new URL(request.url);
  const moment_id = url.searchParams.get("moment_id");
  const nickname = url.searchParams.get("nickname") || "匿名";
  if (!moment_id) return json({ ok: false, error: "缺少 moment_id" }, 400);

  const countRow = await env.DB.prepare(
    "SELECT COUNT(*) AS count FROM moment_dislikes WHERE moment_id = ?"
  ).bind(moment_id).first();
  const dislikedRow = await env.DB.prepare(
    "SELECT id FROM moment_dislikes WHERE moment_id = ? AND nickname = ?"
  ).bind(moment_id, nickname).first();

  return json({ count: countRow?.count ?? 0, hasDisliked: !!dislikedRow });
}

// POST /api/dislike  body: { moment_id, nickname } —— 再点一次取消踩
export async function onRequestPost({ env, request }) {
  const body = await request.json().catch(() => ({}));
  const { moment_id, nickname } = body;
  if (!moment_id) return json({ ok: false, error: "缺少 moment_id" }, 400);

  const nick = String(nickname || "匿名");
  const exist = await env.DB.prepare(
    "SELECT id FROM moment_dislikes WHERE moment_id = ? AND nickname = ?"
  ).bind(moment_id, nick).first();

  if (exist) {
    await env.DB.prepare("DELETE FROM moment_dislikes WHERE id = ?").bind(exist.id).run();
  } else {
    await env.DB.prepare(
      "INSERT INTO moment_dislikes (moment_id, nickname, created_at) VALUES (?, ?, datetime('now'))"
    ).bind(moment_id, nick).run();
  }
  return json({ ok: true, hasDisliked: !exist });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}
