// 账号系统的公共工具（下划线开头的目录不会被 Pages 当成路由）
const COOKIE_NAME = "moment_session";
const SESSION_DAYS = 30;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const json = (data, status = 200, extraHeaders = {}) =>
  Response.json(data, { status, headers: { ...CORS, ...extraHeaders } });

// 用 Web Crypto 做 PBKDF2 加盐哈希，Workers 原生支持，无需依赖
export async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  const bytes = new Uint8Array(bits);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

export function newSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

export function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

// 从请求里取会话 token
export function getToken(request) {
  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(new RegExp("(?:^|;\\s*)" + COOKIE_NAME + "=([^;]+)"));
  return m ? m[1] : null;
}

export function sessionCookie(token) {
  // HttpOnly + SameSite=Lax，刷新页面后浏览器自动带上，身份不丢
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

export function clearCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export const sessionDays = SESSION_DAYS;

// 根据会话 token 取当前登录用户；未登录或过期返回 null
export async function getUser(request, env) {
  const token = getToken(request);
  if (!token) return null;
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    `SELECT u.id, u.username, u.nickname, u.is_admin, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token = ?`
  ).bind(token).first();
  if (!row) return null;
  if (row.expires_at < now) return null;
  // 「老师」昵称固定为管理员，兼容旧会话和旧数据
  const isAdmin = row.nickname === '老师' || !!row.is_admin;
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    isAdmin: isAdmin
  };
}
