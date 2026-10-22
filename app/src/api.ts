// Talking to the Mission HQ backend (Supabase edge functions in the shared project).
// The passcode is typed in the app and kept only in this browser (localStorage), then sent as x-passcode.
export const FUNCTIONS = "https://sldfjyrpopypzbmhvbkq.supabase.co/functions/v1";
const KEY = "hq_passcode";

export const passcode = {
  get: (): string => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } },
  set: (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* private mode: lives for this visit only */ } },
  clear: () => { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } },
};

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// A plain-English message for each kind of failure, shown in the app.
export function explain(status: number, serverMessage?: string): string {
  if (status === 0) return "No connection. Check your internet and try again.";
  if (status === 401) return "Wrong passcode.";
  if (status === 503) return "The passcode isn't set on the server yet. Set HQ_PASSCODE in Supabase (see the steps below).";
  return serverMessage ? `Something went wrong: ${serverMessage}` : `Something went wrong (${status}).`;
}

export async function call<T>(fn: string, init: { method?: "GET" | "POST"; body?: unknown; pass?: string } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${FUNCTIONS}/${fn}`, {
      method: init.method ?? (init.body ? "POST" : "GET"),
      headers: { "x-passcode": init.pass ?? passcode.get(), ...(init.body ? { "content-type": "application/json" } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, explain(0));
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, explain(res.status, (data as { error?: string }).error));
  return data as T;
}

export type PushStatus = { vapid_public: string; devices: number; last_push: string | null; push_error: string | null };
export const pushStatus = (pass?: string) => call<PushStatus>("hq-push", { pass });
