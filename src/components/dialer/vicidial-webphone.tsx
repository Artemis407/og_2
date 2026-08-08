import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";

import { getVicidialWebphoneLaunch } from "@/lib/vicidial/agent-session.functions";
import { useVicidialSession } from "@/lib/vicidial/session-context";

export function VicidialWebphone() {
  const { bootstrap } = useVicidialSession();
  const getLaunch = useServerFn(getVicidialWebphoneLaunch);

  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const shouldLaunch =
    bootstrap.mode === "vicidial" &&
    bootstrap.operational.authenticated &&
    bootstrap.operational.liveSessionActive;

  useEffect(() => {
    if (!shouldLaunch) return;

    let cancelled = false;

    void getLaunch()
      .then((result) => {
        if (cancelled) return;

        if (result.ok) {
          setUrl(result.url);
          setError(null);
        } else {
          setError(result.message);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Could not start the VICIdial webphone.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [getLaunch, shouldLaunch]);

  if (!shouldLaunch) return null;

  if (error) {
    return (
      <div className="fixed bottom-4 right-4 z-50 w-[360px] rounded-xl border border-destructive/40 bg-background p-3 text-xs text-destructive shadow-xl">
        Webphone: {error}
      </div>
    );
  }

  if (!url) {
    return (
      <div className="fixed bottom-4 right-4 z-50 rounded-xl border border-border bg-background px-4 py-3 text-xs text-muted-foreground shadow-xl">
        Starting webphone…
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 overflow-hidden rounded-xl border border-border bg-background shadow-2xl">
      <iframe
        src={url}
        id="vicidial-webphone"
        name="vicidial-webphone"
        title="VICIdial Webphone"
        className="h-[220px] w-[380px] border-0"
        allow="microphone *; speakers *;"
      />
    </div>
  );
}
