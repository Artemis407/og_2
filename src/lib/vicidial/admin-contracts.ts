/**
 * Browser-safe contracts for the Artemis Administrative Login path.
 *
 * These types cross the client boundary, so they carry NO credentials, no DB
 * connection facts, and no internal URLs — only the browser-reachable native
 * admin URL (when one is published) and safe status messaging.
 */

export type AdminDialerOption = {
  dialerId: string;
  label: string;
  isDefault: boolean;
};

export type NativeAdminAccess = {
  /** True when the native administration entry point was located on the dialer. */
  available: boolean;
  /** Browser URL of native admin. Null when not published through Artemis yet. */
  publicUrl: string | null;
  /** True when a reverse-proxy (Apache) change is required to publish it. */
  needsProxyConfiguration: boolean;
  /** Always true: Artemis never bypasses native VICIdial authentication. */
  requiresNativeSignIn: boolean;
  message: string;
};

export type AdminSessionSummary = {
  user: string;
  fullName: string | null;
  userLevel: number;
  dialerId: string;
  startedAt: string;
};

export type AdminGatewayStatus = {
  configured: boolean;
  dialers: AdminDialerOption[];
  selectedDialerId: string | null;
  nativeAdmin: NativeAdminAccess | null;
  minimumUserLevel: number;
  session: AdminSessionSummary | null;
  message: string;
};

export type AdminLoginFailureReason =
  | "invalid_credentials"
  | "insufficient_privilege"
  | "not_configured"
  | "unavailable";

export type AdminLoginResult =
  | {
      ok: true;
      session: AdminSessionSummary;
      nativeAdmin: NativeAdminAccess;
      message: string;
    }
  | {
      ok: false;
      reason: AdminLoginFailureReason;
      message: string;
    };
