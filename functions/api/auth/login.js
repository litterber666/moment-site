// POST /api/auth/login  body: { nickname, password }
// 没有账号，用昵称登录；昵称「老师」+ 密码 985211 为管理员
import { json, hashPassword, newSalt, newToken, sessionCookie, sessionDays } from '../../_lib/auth.js';

const TEACHER_NAME = '老师';
const TEACHER_PASSWORD = '985211';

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

  // 老师账号：自动修正密码为 985211 并设为管理员（兼容之前用别的密码注册过「老师」的情况）
  const isTeacher = user.nickname === TEACHER_NAME || nickname === TEACHER_NAME;
  let passHash = user.pass_hash;
  let salt = user.salt;
  let isAdmin = !!user.is_admin;
  if (isTeacher && password === TEACHER_PASSWORD) {
    salt = newSalt();
    passHash = await hashPassword(TEACHER_PASSWORD, salt);
    await env.DB.prepare(
      'UPDATE users SET pass_hash = ?, salt = ?, is_admin = 1 WHERE id = ?'
    ).bind(passHash, salt, user.id).run();
    isAdmin = true;
  }

  const hash = await hashPassword(password, salt);
  if (hash !== passHash) {
    return json({ ok: false, error: '昵称或密码错误' }, 401);
  }

  const token = newToken();
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    'INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).bind(token, user.id, now, now + sessionDays * 86400).run();

  return json({
    ok: true,
    user: { id: user.id, nickname: user.nickname, isAdmin: isAdmin }
  }, 200, { 'Set-Cookie': sessionCookie(token) });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
