import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Activity, ExternalLink, Loader2, Pause, PhoneCall, Play, Radio, Save } from "lucide-react";
import { toast } from "sonner";
import { useVicidialSession } from "@/lib/vicidial/session-context";
import { requestVicidialManualDial, setVicidialAgentReady, submitVicidialDisposition } from "@/lib/vicidial/control.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const STATE_LABELS = { offline: "Offline", connecting: "Connecting", ready: "Ready", paused: "Paused", ringing: "Ringing", incall: "In call", wrapup: "Wrap-up" } as const;

export function AgentOperationBar() {
  const { bootstrap } = useVicidialSession();
  const queryClient = useQueryClient();
  const readyFn = useServerFn(setVicidialAgentReady);
  const dialFn = useServerFn(requestVicidialManualDial);
  const dispositionFn = useServerFn(submitVicidialDisposition);
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("");
  const [notes, setNotes] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["vicidial", "cockpit-bootstrap"] });
  const ready = useMutation({ mutationFn: (value: boolean) => readyFn({ data: { ready: value } }), onSuccess: (_data, value) => { refresh(); toast.success(value ? "Phone connected — agent is ready" : "Agent paused"); }, onError: (e) => { refresh(); toast.error(e instanceof Error ? e.message : "Could not update status", { duration: 8000 }); } });
  const dial = useMutation({ mutationFn: () => dialFn({ data: { phone } }), onSuccess: () => { setPhone(""); refresh(); toast.success("Manual dial sent to VICIdial"); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Manual dial failed") });
  const disposition = useMutation({ mutationFn: () => dispositionFn({ data: { status, notes } }), onSuccess: () => { setNotes(""); setStatus(""); refresh(); toast.success("Disposition saved"); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Disposition failed") });
  const runtime = bootstrap.runtime;
  const isPaused = runtime.callState === "paused" || runtime.callState === "wrapup";

  return <section className="grid shrink-0 gap-3 rounded-xl border border-border bg-panel/80 p-3 xl:grid-cols-[1.2fr_1fr_1.2fr]" aria-label="Agent call controls">
    <div className="flex min-w-0 items-center gap-3">
      <span className={`grid size-10 place-items-center rounded-xl border ${runtime.callState === "incall" ? "border-live/50 bg-live/10 text-live" : "border-gold/30 bg-gold/10 text-gold"}`}><Activity className="size-4" /></span>
      <div className="min-w-0"><div className="label-caps">Agent status</div><div className="mt-1 flex items-center gap-2"><strong className="font-display text-lg text-foreground">{STATE_LABELS[runtime.callState]}</strong>{runtime.powerDialEnabled && <span className="rounded-full border border-gold/30 px-2 py-0.5 text-[10px] text-gold"><Radio className="mr-1 inline size-3" />Power dial · {runtime.hopperReady} waiting</span>}</div></div>
      <Button size="sm" variant="outline" disabled={ready.isPending || runtime.callState === "incall"} onClick={() => ready.mutate(isPaused)} className="ml-auto border-border">{ready.isPending ? <Loader2 className="animate-spin" /> : isPaused ? <Play /> : <Pause />}{ready.isPending ? "Connecting phone…" : isPaused ? "Go ready" : "Pause"}</Button>
    </div>
    <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (phone.trim()) dial.mutate(); }}><label className="min-w-0 flex-1"><span className="label-caps">Manual dial</span><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" inputMode="tel" className="mt-1 h-9 bg-panel-raised" /></label><Button type="submit" size="sm" disabled={!phone.trim() || dial.isPending || runtime.callState === "incall"} className="bg-gold text-primary-foreground"><PhoneCall /> Dial</Button></form>
    <div className="flex items-end gap-2"><label className="min-w-[120px] flex-1"><span className="label-caps">Disposition</span><select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 h-9 w-full rounded-md border border-input bg-panel-raised px-2 text-xs"><option value="">Select result</option>{bootstrap.reference.dispositions.map((d) => <option key={d.status} value={d.status}>{d.label}</option>)}</select></label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" className="h-9 min-h-9 flex-1 resize-none bg-panel-raised" /><Button size="sm" variant="outline" disabled={!status || !runtime.lead || disposition.isPending} onClick={() => disposition.mutate()}><Save /> Save</Button><a href="/agc/vicidial.php" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1 rounded-md border border-border px-2 text-[10px] text-muted-foreground hover:text-gold" title="Open Native VICIdial Agent"><ExternalLink className="size-3" /> Native</a></div>
  </section>;
}
