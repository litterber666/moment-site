// /api/dislike —— 踩（按登录用户，一人一踩）
import { json, getUser } from '../_lib/auth.js';

// GET /api/dislike?moment_id=1  -> { count, hasDisliked }
export async function onRequestGet({ env, request }) {
  const url = new URL(request.url);
  const momentId = url.searchParams.get("moment_id");
  if (!momentId) return json({ ok: false, error: "缺少 moment_id" }, 400);

  const user = await getUser(request, env);
  const countRow = await env.DB.prepare(
    "SELECT COUNT(*) AS count FROM moment_dislikes WHERE moment_id = ?"
  ).bind(momentId).first();

  let hasDisliked = false;
  if (user) {
    const row = await env.DB.prepare(
      "SELECT id FROM moment_dislikes WHERE moment_id = ? AND user_id = ?"
    ).bind(momentId, user.id).first();
    hasDisliked = !!row;
  }

  return json({ count: countRow?.count ?? 0, hasDisliked });
}

// POST /api/dislike  body: { moment_id } —— 再点一次取消
export async function onRequestPost({ env, request }) {
  const user = await getUser(request, env);
  if (!user) return json({ ok: false, error: '请先登录' }, 401);

  const body = await request.json().catch(() => ({}));
  const momentId = body.moment_id;
  if (!momentId) return json({ ok: false, error: "缺少 moment_id" }, 400);

  const exist = await env.DB.prepare(
    "SELECT id FROM moment_dislikes WHERE moment_id = ? AND user_id = ?"
  ).bind(momentId, user.id).first();

  if (exist) {
    await env.DB.prepare("DELETE FROM moment_dislikes WHERE id = ?").bind(exist.id).run();
  } else {
    await env.DB.prepare(
      "INSERT INTO moment_dislikes (moment_id, user_id, nickname, created_at) VALUES (?, ?, ?, datetime('now'))"
    ).bind(momentId, user.id, user.nickname).run();
  }
  return json({ ok: true });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
