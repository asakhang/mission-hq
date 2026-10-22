import { useEffect, useState } from "react";
import { ApiError, passcode, pushStatus } from "./api";
import Lock from "./Lock";
import Home from "./Home";

export default function App() {
  const [unlocked, setUnlocked] = useState(() => passcode.get() !== "");
  const [lockNote, setLockNote] = useState("");

  // a stored passcode opens the app straight away (also offline); if the server says it's wrong now, lock again
  useEffect(() => {
    if (!unlocked) return;
    pushStatus().catch((e) => {
      if (e instanceof ApiError && e.status === 401) {
        passcode.clear();
        setLockNote("The passcode was changed. Type the new one.");
        setUnlocked(false);
      }
    });
  }, [unlocked]);

  const lock = () => { passcode.clear(); setLockNote(""); setUnlocked(false); };

  return (
    <div className="storm">
      <div className="vortex" aria-hidden="true" />
      {unlocked ? <Home onLock={lock} /> : <Lock note={lockNote} onUnlock={() => setUnlocked(true)} />}
    </div>
  );
}
