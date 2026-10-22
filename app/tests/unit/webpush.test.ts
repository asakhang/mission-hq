// The server's push encryption (supabase/functions/hq-push/webpush.ts) checked by decrypting it the way a phone does
// (RFC 8291). If this breaks, notifications arrive as garbage or not at all.
import { describe, expect, it } from "vitest";
import { b64u, encrypt, makeVapid, unb64u } from "../../../supabase/functions/hq-push/webpush.ts";

const enc = new TextEncoder();
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hmac(key: Uint8Array, data: Uint8Array) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
}

// a fake phone: its key pair and auth secret, and how it decrypts a message
async function phone() {
  const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const pub = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  async function decrypt(body: Uint8Array) {
    const salt = body.slice(0, 16), idlen = body[20], asPub = body.slice(21, 21 + idlen), ct = body.slice(21 + idlen);
    const asKey = await crypto.subtle.importKey("raw", asPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
    const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: asKey }, kp.privateKey, 256));
    const ikm = await hmac(await hmac(auth, shared), cat(enc.encode("WebPush: info\0"), pub, asPub, new Uint8Array([1])));
    const prk = await hmac(salt, ikm);
    const cek = (await hmac(prk, cat(enc.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
    const nonce = (await hmac(prk, cat(enc.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
    const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]);
    const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, k, ct));
    expect(plain[plain.length - 1]).toBe(2); // last-record delimiter
    return new TextDecoder().decode(plain.slice(0, -1));
  }
  return { p256dh: b64u(pub), auth: b64u(auth), decrypt };
}

describe("webpush", () => {
  it("encrypts a message the phone can read back", async () => {
    const p = await phone();
    const msg = JSON.stringify({ title: "Mission HQ", body: "Test push: notifications reach this phone." });
    const body = await encrypt(p.p256dh, p.auth, enc.encode(msg));
    expect([...body.slice(16, 20)]).toEqual([0, 0, 16, 0]); // record size 4096
    expect(await p.decrypt(body)).toBe(msg);
  });

  it("makes VAPID keys the browser accepts (65-byte uncompressed P-256 point)", async () => {
    const v = await makeVapid();
    const pub = unb64u(v.publicKey);
    expect(pub.length).toBe(65);
    expect(pub[0]).toBe(4);
    expect(JSON.parse(v.privateJwk).kty).toBe("EC");
  });
});
