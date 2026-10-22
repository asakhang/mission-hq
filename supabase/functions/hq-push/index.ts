// Edge function "hq-push": browser notifications from the Mission HQ app to Asa's phone (web push, no extra app).
// Auth: header x-passcode = the HQ_PASSCODE secret (Asa sets it in the Supabase dashboard; never in code or chat).
//   GET                                          -> {vapid_public, devices, last_push, push_error}; also how the app checks the passcode
//   POST {action:"subscribe", sub, label?}       -> this phone's browser turns notifications on
//   POST {action:"unsubscribe", endpoint}        -> and off
//   POST {action:"test"}                         -> sends "Test push" to every subscribed phone, returns {sent, devices, errors}
// Data lives in schema hq (not exposed to the public API), read over the direct database connection.
// VAPID keys: on first use they are copied from Kamernet Live's app_config (same keys, same github.io origin),
// or made fresh if those don't exist. The private key never leaves the server.
import postgres from "npm:postgres@3.4.5";
import { makeVapid, sendWebPush } from "./webpush.ts";

const APP = "https://asakhang.github.io/mission-hq/";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-passcode, apikey, authorization",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2 });

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
async function cfg(key: string): Promise<string> {
  const rows = await sql`select value from hq.config where key = ${key}`;
  return rows[0]?.value ?? "";
}
const setCfg = (key: string, value: string) =>
  sql`insert into hq.config (key, value) values (${key}, ${value})
      on conflict (key) do update set value = excluded.value, updated_at = now()`;

async function vapid() {
  let [publicKey, privateJwk] = await Promise.all([cfg("vapid_public"), cfg("vapid_private")]);
  if (!publicKey || !privateJwk) {
    const old = await sql`select key, value from public.app_config where key in ('vapid_public', 'vapid_private')`.catch(() => []);
    const k = Object.fromEntries(old.map((r) => [r.key, r.value]));
    const v = k.vapid_public && k.vapid_private ? { publicKey: k.vapid_public, privateJwk: k.vapid_private } : await makeVapid();
    await setCfg("vapid_public", v.publicKey);
    await setCfg("vapid_private", v.privateJwk);
    publicKey = v.publicKey; privateJwk = v.privateJwk;
  }
  return { publicKey, privateJwk, subject: APP };
}

// send one notification to every subscribed phone; tapping it opens `url` (default: the app)
async function push(title: string, body: string, url = APP, tag?: string) {
  const subs = await sql`select endpoint, p256dh, auth from hq.push_subs`;
  const errors: string[] = [];
  let sent = 0;
  if (subs.length) {
    const v = await vapid();
    for (const s of subs) {
      const sub = { endpoint: s.endpoint as string, p256dh: s.p256dh as string, auth: s.auth as string };
      const r = await sendWebPush(sub, { title, body: body.slice(0, 300), url, tag }, v).catch((e) => ({ status: 0, text: String(e) }));
      if (r.status >= 200 && r.status < 300) { sent++; await sql`update hq.push_subs set last_ok_at = now() where endpoint = ${sub.endpoint}`; }
      else if (r.status === 404 || r.status === 410) await sql`delete from hq.push_subs where endpoint = ${sub.endpoint}`; // phone unsubscribed
      else errors.push(`${r.status} ${r.text}`);
    }
  }
  if (sent) await setCfg("last_push", new Date().toISOString());
  if (errors.length) await setCfg("push_error", `${new Date().toISOString()} ${errors.join(" | ")}`.slice(0, 400));
  return { sent, devices: subs.length, errors };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const pass = Deno.env.get("HQ_PASSCODE");
  if (!pass) return reply({ error: "HQ_PASSCODE is not set yet (Supabase dashboard > Edge Functions > Secrets)" }, 503);
  if (!same(req.headers.get("x-passcode") ?? "", pass)) return reply({ error: "wrong passcode" }, 401);

  try {
    if (req.method === "GET") {
      const [{ n }] = await sql`select count(*)::int as n from hq.push_subs`;
      const [lastPush, pushErr] = await Promise.all([cfg("last_push"), cfg("push_error")]);
      return reply({ vapid_public: (await vapid()).publicKey, devices: n, last_push: lastPush || null, push_error: pushErr || null });
    }
    if (req.method !== "POST") return reply({ error: "GET or POST" }, 405);
    const b = await req.json().catch(() => ({})) as Record<string, unknown>;

    if (b.action === "subscribe") {
      const s = (b.sub ?? {}) as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
      if (!s.endpoint?.startsWith("https://") || !s.keys?.p256dh || !s.keys?.auth) return reply({ error: "bad subscription" }, 400);
      const label = clip(b.label, 80) || null;
      await sql`insert into hq.push_subs (endpoint, p256dh, auth, label) values (${s.endpoint}, ${s.keys.p256dh}, ${s.keys.auth}, ${label})
                on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label`;
      return reply({ ok: true });
    }
    if (b.action === "unsubscribe") {
      await sql`delete from hq.push_subs where endpoint = ${String(b.endpoint ?? "")}`;
      return reply({ ok: true });
    }
    if (b.action === "test") {
      return reply({ ok: true, ...(await push("Mission HQ", "Test push: notifications reach this phone.", APP, "hq-test")) });
    }
    return reply({ error: "unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return reply({ error: String(e).slice(0, 300) }, 500);
  }
});
