// /api/moments —— 动态的查、增、删（发布和删除按登录用户校验）
import { json, getUser } from '../_lib/auth.js';

export async function onRequestGet({ env, request }) {
  const { results } = await env.DB.prepare(
    "SELECT * FROM moments ORDER BY created_at DESC, id DESC"
  ).all();
  return json(results);
}

export async function onRequestPost({ env, request }) {
  const user = await getUser(request, env);
  if (!user) return json({ ok: false, error: '请先登录' }, 401);

  const body = await request.json().catch(() => ({}));
  const content = String(body.content || '').trim();
  if (!content) return json({ ok: false, error: '动态内容不能为空' }, 400);

  await env.DB.prepare(
    "INSERT INTO moments (user_id, nickname, content, created_at) VALUES (?, ?, ?, datetime('now'))"
  ).bind(user.id, user.nickname, content).run();
  return json({ ok: true });
}

export async function onRequestDelete({ env, request }) {
  const user = await getUser(request, env);
  if (!user) return json({ ok: false, error: '请先登录' }, 401);

  const body = await request.json().catch(() => ({}));
  const id = body.id;
  if (!id) return json({ ok: false, error: '缺少动态 id' }, 400);

  const moment = await env.DB.prepare("SELECT user_id FROM moments WHERE id = ?").bind(id).first();
  if (!moment) return json({ ok: false, error: '动态不存在' }, 404);
  // 旧动态没有 user_id（账号系统之前的数据），任何登录用户都可清理；新动态按作者或管理员判断
  if (moment.user_id != null && !user.isAdmin && moment.user_id !== user.id) {
    return json({ ok: false, error: '只能删除自己发布的动态' }, 403);
  }

  await env.DB.prepare("DELETE FROM moments WHERE id = ?").bind(id).run();
  await env.DB.prepare("DELETE FROM moment_comments WHERE moment_id = ?").bind(id).run();
  await env.DB.prepare("DELETE FROM moment_likes WHERE moment_id = ?").bind(id).run();
  try {
    await env.DB.prepare("DELETE FROM moment_dislikes WHERE moment_id = ?").bind(id).run();
  } catch (e) { /* 表不存在则跳过 */ }
  return json({ ok: true });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
