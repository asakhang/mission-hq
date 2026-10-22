// Phone notifications: register the service worker, subscribe this browser, send a test.
import { call, pushStatus } from "./api";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

// base64url (as the server sends the VAPID public key) -> bytes for pushManager.subscribe
export function b64uToBytes(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function registerSW() {
  if (!("serviceWorker" in navigator)) return null;
  return navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL });
}

export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

// asks permission (once), subscribes with the server's key and saves the subscription on the server
export async function turnOn(): Promise<void> {
  if (!pushSupported()) throw new Error("This browser can't do notifications. Use Chrome on your phone, and install the app.");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("Notifications are blocked. Allow them for this app in Chrome's site settings.");
  const { vapid_public } = await pushStatus();
  const reg = await navigator.serviceWorker.ready;
  const key = b64uToBytes(vapid_public);
  let sub = await reg.pushManager.getSubscription();
  const same = sub?.options.applicationServerKey && sameBytes(new Uint8Array(sub.options.applicationServerKey), key);
  if (sub && !same) { await sub.unsubscribe(); sub = null; }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await call("hq-push", { body: { action: "subscribe", sub: sub.toJSON(), label: deviceLabel() } });
}

export async function turnOff(): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  await call("hq-push", { body: { action: "unsubscribe", endpoint: sub.endpoint } });
  await sub.unsubscribe();
}

export const sendTest = () => call<{ sent: number; devices: number; errors: string[] }>("hq-push", { body: { action: "test" } });

function sameBytes(a: Uint8Array, b: Uint8Array) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}
function deviceLabel() {
  const ua = navigator.userAgent;
  return /Android/.test(ua) ? "Android phone" : /iPhone|iPad/.test(ua) ? "iPhone" : /Windows/.test(ua) ? "Windows PC" : "Browser";
}
