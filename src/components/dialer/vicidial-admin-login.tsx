import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { ExternalLink, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { artemisAdminLogin, getArtemisAdminGatewayStatus } from "@/lib/vicidial/admin.functions";
import { artemisAdminSignIn } from "@/lib/auth/auth.functions";
import type { AdminLoginResult, NativeAdminAccess } from "@/lib/vicidial/admin-contracts";

/**
 * Administrative Login — a secure gateway to the NATIVE VICIdial administration
 * interface for the selected dialer.
 *
 * Artemis verifies a real VICIdial administrator (privilege + active account)
 * server-side, then hands the administrator to native admin, which keeps its own
 * authentication. No credential is ever placed in a URL or stored client-side.
 */
export function VicidialAdminLoginForm() {
  const navigate = useNavigate();
  const statusFn = useServerFn(getArtemisAdminGatewayStatus);
  const loginFn = useServerFn(artemisAdminLogin);
  const canonicalLoginFn = useServerFn(artemisAdminSignIn);

  const status = useQuery({
    queryKey: ["vicidial", "admin-gateway"],
    queryFn: () => statusFn(),
    staleTime: 30_000,
    retry: false,
  });

  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [granted, setGranted] = useState<Extract<AdminLoginResult, { ok: true }> | null>(null);

  const dialerId = status.data?.selectedDialerId ?? undefined;

  const login = useMutation({
    mutationFn: async (values: { user: string; password: string }) => {
      if (values.user.includes("@")) {
        const result = await canonicalLoginFn({
          data: { email: values.user, password: values.password },
        });
        return result.ok
          ? { ok: true as const, canonical: true as const }
          : { ok: false as const, canonical: true as const, message: result.message };
      }
      return loginFn({ data: { ...values, dialerId } });
    },
    onSuccess: (result) => {
      // The password is discarded the moment the server responds.
      setPassword("");
      if (result.ok) {
        setError(null);
        if ("canonical" in result) {
          void navigate({ to: "/command-center", replace: true });
          return;
        }
        setGranted(result);
        void navigate({ to: "/admin", replace: true });
        return;
      }
      setGranted(null);
      setError(result.message);
    },

    onError: () => setError("Administrative sign-in is temporarily unavailable. Please try again."),
  });

  if (status.isLoading) {
    return (
      <div className="flex items-center gap-2 py-6 text-[12.5px] text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-artemis-violet/70" /> Checking administrative
        gateway…
      </div>
    );
  }

  const gateway = status.data;
  const native: NativeAdminAccess | null = granted?.nativeAdmin ?? gateway?.nativeAdmin ?? null;

  if (gateway && !gateway.configured) {
    return (
      <div className="rounded-lg border border-border bg-panel-raised/70 px-4 py-3 text-[12.5px] text-muted-foreground">
        <ShieldAlert className="mb-2 size-4 text-artemis-violet" />
        {gateway.message}
      </div>
    );
  }

  if (granted) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-border bg-panel-raised/70 px-4 py-3">
          <div className="flex items-center gap-2 font-instrument text-[10px] uppercase tracking-[0.16em] text-live">
            <ShieldCheck className="size-3.5" /> Administrator verified
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
            {granted.session.fullName ?? granted.session.user} · level {granted.session.userLevel}
          </p>
          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
            Artemis has verified your administrative access. Native VICIdial administration uses its
            own secure sign-in.
          </p>
        </div>

        {native?.publicUrl ? (
          <>
            <Button asChild className="h-11 w-full">
              <a
                href={native.publicUrl}
                target="_self"
                rel="noreferrer"
                data-testid="open-native-admin"
              >
                Open Native VICIdial Administration <ExternalLink className="ml-2 size-4" />
              </a>
            </Button>
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              Your browser may ask you to enter your VICIdial administrator credentials again.
            </p>
          </>
        ) : (
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            The native administration interface is not published through this domain yet. An
            operator must complete the web-server configuration step before it can be opened from
            here.
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        login.mutate({ user: user.trim(), password });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="admin-user" className="label-caps">
          Artemis email or VICIdial administrator ID
        </Label>
        <Input
          id="admin-user"
          value={user}
          onChange={(event) => setUser(event.target.value)}
          autoComplete="username"
          spellCheck={false}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="admin-password" className="label-caps">
          Password
        </Label>
        <Input
          id="admin-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
      </div>

      {error && (
        <p role="alert" className="text-[12px] leading-relaxed text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" className="h-11 w-full" disabled={login.isPending}>
        {login.isPending ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" /> Verifying administrator…
          </>
        ) : (
          "Administrative Sign In"
        )}
      </Button>

      {native && (
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          {native.message} A separate native dialer sign-in is required — Artemis never bypasses it.
        </p>
      )}
    </form>
  );
}
