// POST /api/auth/login  body: { nickname, password }
// 没有账号，用昵称登录
import { json, hashPassword, newToken, sessionCookie, sessionDays } from '../../_lib/auth.js';

export async function onRequestPost({ env, request }) {
  const body = await request.json().catch(() => ({}));
  const nickname = String(body.nickname || '').trim();
  const password = String(body.password || '');
  if (!nickname || !password) {
    return json({ ok: false, error: '请输入昵称和密码' }, 400);
  }

  // 新数据 username 列也存昵称；旧数据账号在 username、昵称在 nickname，两处都查兼容老用户
  const user = await env.DB.prepare(
    'SELECT id, username, nickname, pass_hash, salt, is_admin FROM users WHERE nickname = ? OR username = ?'
  ).bind(nickname, nickname).first();
  if (!user) {
    return json({ ok: false, error: '昵称或密码错误' }, 401);
  }

  const hash = await hashPassword(password, user.salt);
  if (hash !== user.pass_hash) {
    return json({ ok: false, error: '昵称或密码错误' }, 401);
  }

  const token = newToken();
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    'INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).bind(token, user.id, now, now + sessionDays * 86400).run();

  return json({
    ok: true,
    user: { id: user.id, nickname: user.nickname, isAdmin: !!user.is_admin }
  }, 200, { 'Set-Cookie': sessionCookie(token) });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
