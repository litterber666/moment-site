// POST /api/auth/register  body: { nickname, password }
// 没有账号，昵称即登录名，也是显示名
// 昵称「老师」为管理员，密码固定 985211
import { json, hashPassword, newSalt } from '../../_lib/auth.js';

const TEACHER_NAME = '老师';
const TEACHER_PASSWORD = '985211';

export async function onRequestPost({ env, request }) {
  const body = await request.json().catch(() => ({}));
  const nickname = String(body.nickname || '').trim();
  const password = String(body.password || '');

  if (!nickname || !password) {
    return json({ ok: false, error: '昵称和密码不能为空' }, 400);
  }
  if (nickname.length < 2 || nickname.length > 20) {
    return json({ ok: false, error: '昵称长度需为 2-20 个字符' }, 400);
  }

  // 昵称不能包含「老师」字样，避免学生冒充老师；唯一例外是精确的「老师」（管理员账号）
  const isTeacher = nickname === TEACHER_NAME;
  if (!isTeacher && nickname.includes(TEACHER_NAME)) {
    return json({ ok: false, error: '昵称不能包含「老师」字样' }, 400);
  }

  // 老师账号：密码强制为 985211，并直接设为管理员
  const finalPassword = isTeacher ? TEACHER_PASSWORD : password;
  if (finalPassword.length < 6) {
    return json({ ok: false, error: '密码至少 6 位' }, 400);
  }

  // 旧数据账号在 username 列，昵称在 nickname 列，两处都查一遍避免重名
  const exists = await env.DB.prepare(
    'SELECT id FROM users WHERE nickname = ? OR username = ?'
  ).bind(nickname, nickname).first();
  if (exists) {
    return json({ ok: false, error: '这个昵称已被使用' }, 400);
  }

  const salt = newSalt();
  const passHash = await hashPassword(finalPassword, salt);
  // username 列沿用存昵称，满足表结构 NOT NULL UNIQUE，无需改表
  await env.DB.prepare(
    "INSERT INTO users (username, nickname, pass_hash, salt, is_admin, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))"
  ).bind(nickname, nickname, passHash, salt, isTeacher ? 1 : 0).run();

  return json({ ok: true });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
