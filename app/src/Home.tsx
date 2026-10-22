import { useCallback, useEffect, useState } from "react";
import { pushStatus, type PushStatus } from "./api";
import { currentSubscription, pushSupported, sendTest, turnOff, turnOn } from "./push";
import { PROJECTS } from "./projects";

type InstallPrompt = Event & { prompt: () => Promise<void> };

export default function Home({ onLock }: { onLock: () => void }) {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [install, setInstall] = useState<InstallPrompt | null>(null);
  const standalone = typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches;

  const refresh = useCallback(async () => {
    setSubscribed(!!(await currentSubscription().catch(() => null)));
    setStatus(await pushStatus().catch(() => null));
  }, []);

  useEffect(() => {
    refresh();
    const onPrompt = (e: Event) => { e.preventDefault(); setInstall(e as InstallPrompt); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, [refresh]);

  async function run(job: () => Promise<string>) {
    setBusy(true); setMsg(null);
    try { setMsg({ text: await job() }); } catch (e) { setMsg({ text: e instanceof Error ? e.message : String(e), bad: true }); }
    finally { setBusy(false); refresh(); }
  }

  const testPush = () => run(async () => {
    if (!subscribed) await turnOn();
    const r = await sendTest();
    if (r.sent) return `Sent to ${r.sent} device${r.sent === 1 ? "" : "s"}. It should pop up in a few seconds.`;
    throw new Error(r.errors.length ? `Not delivered: ${r.errors[0]}` : "No device has notifications on yet.");
  });

  return (
    <main className="home">
      <header>
        <h1>Mission HQ</h1>
        <button className="ghost" onClick={onLock}>Lock</button>
      </header>

      {!standalone && (
        <section className="card hint">
          <h2>Install the app</h2>
          {install
            ? <button onClick={() => install.prompt().then(() => setInstall(null))}>Install Mission HQ</button>
            : <p className="muted">In Chrome, tap the ⋮ menu, then "Install app" (or "Add to Home screen").</p>}
        </section>
      )}

      <section className="tiles" aria-label="Projects">
        {PROJECTS.map((p) => (
          <article key={p.id} className="card tile">
            <h2>{p.name}</h2>
            <p className="muted">{p.line}</p>
            {p.link && <a href={p.link.url} target="_blank" rel="noreferrer">{p.link.label} →</a>}
          </article>
        ))}
      </section>

      <section className="card">
        <h2>Notifications</h2>
        <p className="muted">
          {!pushSupported() ? "This browser can't do notifications." :
            subscribed ? "On for this phone." : "Off for this phone."}
          {status && ` ${status.devices} device${status.devices === 1 ? "" : "s"} signed up.`}
          {status?.last_push && ` Last push ${new Date(status.last_push).toLocaleString()}.`}
        </p>
        <div className="row">
          <button onClick={testPush} disabled={busy}>{busy ? "Working…" : "Send test push"}</button>
          {subscribed && <button className="ghost" disabled={busy} onClick={() => run(async () => { await turnOff(); return "Notifications off for this phone."; })}>Turn off</button>}
        </div>
        {msg && <p className={msg.bad ? "error" : "ok"} role="status">{msg.text}</p>}
        {status?.push_error && <p className="muted small">Last push problem: {status.push_error}</p>}
      </section>

      <footer className="muted small">Version {__APP_VERSION__} · built {__BUILD_TIME__} UTC</footer>
    </main>
  );
}
