import { useEffect, useRef, useState } from "react";
import { verify } from "../lock.js";
import { APP_NAME } from "../platform.js";

export default function LockScreen({ onUnlock }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  async function unlock() {
    setError("");
    setBusy(true);
    try {
      await verify("Unlock to see your expenses");
      onUnlock();
    } catch {
      setError("Not unlocked. Try again.");
    } finally {
      setBusy(false);
    }
  }

  // Ask straight away when the lock screen appears.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    unlock();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="lock">
      <img src="/logo.svg" alt="" />
      <h1>{APP_NAME}</h1>
      <p className="muted">Locked with your fingerprint</p>
      <button className="primary" onClick={unlock} disabled={busy}>
        🔓 Unlock
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
