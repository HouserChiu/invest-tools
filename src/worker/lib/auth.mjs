import { first, run } from "../repositories/d1-client.mjs";
import { parseCookies } from "./cookies.mjs";
import { sha256 } from "./crypto.mjs";
import { mapUser } from "./mappers.mjs";

// Sign-in is handled by the aitrd.xyz account service (aitrd-home Worker),
// which sets this cookie for the whole domain. Its database is bound here as
// ACCOUNTS; this app's own users table only links account_id to local data.
const SESSION_COOKIE_NAME = "aitrd_session";

async function findAccount(env, token) {
  return env.ACCOUNTS.prepare(
    `SELECT accounts.id, accounts.email FROM sessions
     JOIN accounts ON accounts.id = sessions.account_id
     WHERE sessions.token_hash = ? AND sessions.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     LIMIT 1`
  )
    .bind(await sha256(token))
    .first();
}

const USER_COLUMNS = "id, username, invite_code, invited_by, created_at";

async function findOrCreateLocalUser(env, account) {
  const existing = await first(env, `SELECT ${USER_COLUMNS} FROM users WHERE account_id = ? LIMIT 1`, [account.id]);
  if (existing) return existing;

  // First visit from this account. Never adopt an unlinked user with the same
  // name: usernames were self-chosen before accounts existed, so a match does
  // not prove ownership. The password column is unused now.
  const taken = await first(env, "SELECT 1 FROM users WHERE username = ? LIMIT 1", [account.email]);
  const username = taken ? `${account.email}#${account.id.slice(0, 8)}` : account.email;
  await run(env, "INSERT INTO users (id, username, password_hash, account_id) VALUES (?, ?, ?, ?)", [
    crypto.randomUUID(),
    username,
    "!",
    account.id,
  ]);
  return first(env, `SELECT ${USER_COLUMNS} FROM users WHERE account_id = ? LIMIT 1`, [account.id]);
}

export async function getAuthenticatedUser(env, request) {
  const cookies = parseCookies(request.headers.get("cookie") || "");
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;

  const account = await findAccount(env, token);
  if (!account) return null;

  const user = mapUser(await findOrCreateLocalUser(env, account));
  return user && { ...user, email: account.email };
}
