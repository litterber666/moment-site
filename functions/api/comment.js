// /api/comment —— 评论接口（操作 moment_comments 表，按登录用户校验）
import { json, getUser } from '../_lib/auth.js';

// GET /api/comment?moment_id=1 —— 只返回这条动态下的评论
export async function onRequestGet({ env, request }) {
  const url = new URL(request.url);
  const momentId = url.searchParams.get("moment_id");
  if (!momentId) return json({ ok: false, error: "缺少 moment_id" }, 400);

  const { results } = await env.DB.prepare(
    "SELECT * FROM moment_comments WHERE moment_id = ? ORDER BY id ASC"
  ).bind(momentId).all();

  return json(results);
}

// POST /api/comment  body: { moment_id, content } —— 昵称取登录用户，前端传的不算
export async function onRequestPost({ env, request }) {
  const user = await getUser(request, env);
  if (!user) return json({ ok: false, error: '请先登录' }, 401);

  const body = await request.json().catch(() => ({}));
  const momentId = body.moment_id;
  const text = String(body.content || '').trim();
  if (!momentId || !text) {
    return json({ ok: false, error: "moment_id 和评论内容不能为空" }, 400);
  }

  try {
    await env.DB.prepare(
      "INSERT INTO moment_comments (moment_id, user_id, nickname, content, created_at) VALUES (?, ?, ?, ?, datetime('now'))"
    ).bind(momentId, user.id, user.nickname, text).run();
  } catch (e) {
    await env.DB.prepare(
      "INSERT INTO moment_comments (moment_id, user_id, nickname, content) VALUES (?, ?, ?, ?)"
    ).bind(momentId, user.id, user.nickname, text).run();
  }

  return json({ ok: true });
}

// DELETE /api/comment  body: { id: 评论ID } —— 只删这一条，作者或管理员
export async function onRequestDelete({ env, request }) {
  const user = await getUser(request, env);
  if (!user) return json({ ok: false, error: '请先登录' }, 401);

  const body = await request.json().catch(() => ({}));
  const rawId = body.id ?? body.cid ?? body.comment_id;
  if (rawId === undefined || rawId === null || rawId === "" || rawId === "undefined") {
    return json({ ok: false, error: "缺少评论 id" }, 400);
  }

  const numericId = Number(rawId);
  const id = Number.isFinite(numericId) ? numericId : rawId;

  const row = await env.DB.prepare("SELECT id, user_id FROM moment_comments WHERE id = ?").bind(id).first();
  if (!row) return json({ ok: false, error: "没有找到该评论，可能已被删除" }, 404);
  // 旧评论没有 user_id（账号系统之前的数据），任何登录用户都可清理；新评论按作者或管理员判断
  if (row.user_id != null && !user.isAdmin && row.user_id !== user.id) {
    return json({ ok: false, error: '只能删除自己发布的评论' }, 403);
  }

  await env.DB.prepare("DELETE FROM moment_comments WHERE id = ?").bind(id).run();
  return json({ ok: true, deleted: 1 });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
