// POST /api/auth/admin —— 已停用
// 管理员不再靠密码开关，改为固定昵称「老师」（密码 985211）登录后自动拥有管理员权限。
// 保留此文件只是避免旧链接 404；任何提权请求都会被拒绝。
import { json } from '../../_lib/auth.js';

export async function onRequestPost() {
  return json({ ok: false, error: '该功能已取消，管理员账号为「老师」' }, 403);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
