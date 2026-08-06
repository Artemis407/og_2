import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Headphones, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { vicidialAgentLogin } from "@/lib/vicidial/agent-session.functions";
import { useVicidialLoginCapabilities } from "@/lib/vicidial/use-vicidial-session";

/**
 * Real VICIdial agent sign-in. Collects only the credentials this milestone
 * requires (username + password). Server IP, phone and campaign are resolved
 * server-side. No credential is persisted client-side.
 */
export function VicidialAgentLoginForm() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: capabilities, isLoading } = useVicidialLoginCapabilities();
  const login = useServerFn(vicidialAgentLogin);

  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (values: { user: string; password: string }) => login({ data: { values } }),
    onSuccess: async (result) => {
      if (result.ok) {
        setPassword("");
        setError(null);
        await queryClient.invalidateQueries({ queryKey: ["vicidial", "cockpit-bootstrap"] });
        navigate({ to: "/cockpit" });
        return;
      }
      setError(result.message);
    },
    onError: () => setError("Sign-in is temporarily unavailable. Please try again."),
  });

  // Live VICIdial sign-in is only offered once the server reports it is ready.
  const ready = capabilities?.readiness === "ready";

  if (isLoading || !ready) {
    return (
      <Button
        onClick={() => navigate({ to: "/cockpit" })}
        className="mt-5 h-12 w-full justify-between bg-gold text-primary-foreground hover:bg-gold-soft"
      >
        <span className="flex items-center gap-2 font-instrument text-[11px] uppercase tracking-[0.09em]">
          <Headphones className="size-4" /> Agent Login
        </span>
        <ArrowRight className="size-4" />
      </Button>
    );
  }

  return (
    <form
      className="mt-5 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        mutation.mutate({ user: user.trim(), password });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="vicidial-user" className="label-caps">
          Agent ID
        </Label>
        <Input
          id="vicidial-user"
          name="username"
          autoComplete="username"
          value={user}
          onChange={(event) => setUser(event.target.value)}
          className="h-11 bg-panel-raised"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="vicidial-password" className="label-caps">
          Agent Password
        </Label>
        <Input
          id="vicidial-password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="h-11 bg-panel-raised"
          required
        />
      </div>

      {error && (
        <p role="alert" className="text-[12px] text-destructive">
          {error}
        </p>
      )}

      <Button
        type="submit"
        disabled={mutation.isPending}
        className="h-12 w-full justify-between bg-gold text-primary-foreground hover:bg-gold-soft"
      >
        <span className="flex items-center gap-2 font-instrument text-[11px] uppercase tracking-[0.09em]">
          {mutation.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Headphones className="size-4" />
          )}
          {mutation.isPending ? "Signing in…" : "Agent Login"}
        </span>
        <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}
