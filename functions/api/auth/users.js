// /api/auth/users —— 账户管理（仅管理员「老师」可用）
// GET  ? 返回所有用户列表（不含密码哈希）
// DELETE body:{id} 删除指定用户及其全部数据，不允许删除管理员自己
import { json, getUser } from '../../_lib/auth.js';

// 统一检查管理员身份
async function requireAdmin(env, request) {
  const user = await getUser(request, env);
  if (!user) return { error: json({ ok: false, error: '请先登录' }, 401) };
  if (!user.isAdmin) return { error: json({ ok: false, error: '只有管理员可以管理账户' }, 403) };
  return { user };
}

// GET /api/auth/users —— 列出所有用户
export async function onRequestGet({ env, request }) {
  const auth = await requireAdmin(env, request);
  if (auth.error) return auth.error;

  const { results } = await env.DB.prepare(
    "SELECT id, nickname, is_admin, created_at FROM users ORDER BY id ASC"
  ).all();
  return json(results);
}

// DELETE /api/auth/users  body:{id} —— 删除用户及其所有数据
export async function onRequestDelete({ env, request }) {
  const auth = await requireAdmin(env, request);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => ({}));
  const rawId = body.id;
  const id = Number(rawId);
  if (!Number.isFinite(id)) return json({ ok: false, error: '缺少有效的用户 id' }, 400);

  const target = await env.DB.prepare("SELECT id, nickname, is_admin FROM users WHERE id = ?").bind(id).first();
  if (!target) return json({ ok: false, error: '该用户不存在' }, 404);
  if (target.is_admin) return json({ ok: false, error: '不能删除管理员账号' }, 403);

  // 1) 先删掉该用户发布的动态下面的所有评论/点赞/踩（别人对这些动态的互动也一起清掉）
  await env.DB.prepare("DELETE FROM moment_comments WHERE moment_id IN (SELECT id FROM moments WHERE user_id = ?)").bind(id).run();
  await env.DB.prepare("DELETE FROM moment_likes WHERE moment_id IN (SELECT id FROM moments WHERE user_id = ?)").bind(id).run();
  try {
    await env.DB.prepare("DELETE FROM moment_dislikes WHERE moment_id IN (SELECT id FROM moments WHERE user_id = ?)").bind(id).run();
  } catch (e) { /* 旧表可能不存在 */ }

  // 2) 删掉该用户自己的动态
  await env.DB.prepare("DELETE FROM moments WHERE user_id = ?").bind(id).run();

  // 3) 删掉该用户在别人动态下的评论/点赞/踩
  await env.DB.prepare("DELETE FROM moment_comments WHERE user_id = ?").bind(id).run();
  await env.DB.prepare("DELETE FROM moment_likes WHERE user_id = ?").bind(id).run();
  try {
    await env.DB.prepare("DELETE FROM moment_dislikes WHERE user_id = ?").bind(id).run();
  } catch (e) { /* 旧表可能不存在 */ }

  // 4) 删掉该用户的登录会话，最后删账号本身
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id).run();
  await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id).run();

  return json({ ok: true, deleted: target.nickname });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
