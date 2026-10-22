import { useState, type FormEvent } from "react";
import { ApiError, passcode, pushStatus } from "./api";

const SECRETS_PAGE = "https://supabase.com/dashboard/project/sldfjyrpopypzbmhvbkq/functions/secrets";

// Same pattern as Kamernet Live: the passcode is checked by the server and then kept only in this browser.
export default function Lock({ note, onUnlock }: { note: string; onUnlock: () => void }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notSet, setNotSet] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    setBusy(true); setError(""); setNotSet(false);
    try {
      await pushStatus(value.trim());
      passcode.set(value.trim());
      onUnlock();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setNotSet(err instanceof ApiError && err.status === 503);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="lock">
      <h1>Mission HQ</h1>
      <p className="muted">{note || "Type your passcode to open HQ."}</p>
      <form onSubmit={submit}>
        <label htmlFor="pass" className="sr-only">Passcode</label>
        <input id="pass" type="password" autoComplete="current-password" placeholder="Passcode"
          value={value} onChange={(e) => setValue(e.target.value)} disabled={busy} />
        <button type="submit" disabled={busy || !value.trim()}>{busy ? "Checking…" : "Unlock"}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {notSet && (
        <ol className="steps">
          <li>Open <a href={SECRETS_PAGE} target="_blank" rel="noreferrer">Supabase → Edge Functions → Secrets</a>.</li>
          <li>Add a secret named <code>HQ_PASSCODE</code> with a passcode you choose, and save.</li>
          <li>Come back here and type that same passcode.</li>
        </ol>
      )}
    </main>
  );
}
