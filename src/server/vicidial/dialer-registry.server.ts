/**
 * Dialer registry + native VICIdial admin entry-point discovery (server-only).
 *
 * Artemis is designed to eventually manage MULTIPLE VICIdial installations, so
 * every admin gateway decision is made against a *dialer target* record rather
 * than hardcoded server facts. The current deployment declares exactly one
 * target (the configured VICIdial VPS) and uses it as the default.
 *
 * SECURITY:
 *  - No DB credentials, session secrets, or passwords are read here.
 *  - Discovery is an unauthenticated HTTP probe: it never sends credentials and
 *    never follows redirects into an authenticated area.
 */
import { readVicidialConfig } from "./connector.server";

export type DialerTarget = {
  /** Stable id Artemis uses to select a dialer. */
  dialerId: string;
  label: string;
  /** True for the default target of this deployment. */
  isDefault: boolean;
  /**
   * Internal base URL of the native VICIdial web application, reachable from the
   * Artemis server (may be loopback/private — never handed to the browser).
   */
  internalBaseUrl: string;
  /**
   * Browser-reachable base URL for native admin, when one is configured
   * (reverse-proxied path or admin hostname). Null when not yet exposed.
   */
  publicBaseUrl: string | null;
};

export type NativeAdminEntryPoint = {
  dialerId: string;
  /** Discovered path, e.g. "/vicidial/admin.php". Null when not discovered. */
  path: string | null;
  /** Full browser URL an authorized administrator is sent to. Null when unset. */
  publicUrl: string | null;
  /** How the path was determined. */
  source: "configured" | "probed" | "unknown";
  /** HTTP status the probe observed for the winning candidate. */
  probeStatus: number | null;
  /**
   * True when native admin is reachable from the Artemis server but has no
   * browser-reachable URL yet (Apache/reverse-proxy change required).
   */
  needsProxyConfiguration: boolean;
  /** Safe, credential-free operator message. */
  message: string;
};

/** Candidate native admin paths, most specific first. Never guessed silently. */
const CANDIDATE_ADMIN_PATHS = [
  "/vicidial/admin.php",
  "/admin.php",
  "/vicidial/admin/admin.php",
  "/agc/admin.php",
] as const;

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

/**
 * Declares the dialer targets for this deployment.
 *
 * Env (all optional except the VICIdial connector config):
 *  - VICIDIAL_ADMIN_INTERNAL_BASE_URL  internal base URL (default http://<server ip>)
 *  - VICIDIAL_ADMIN_PUBLIC_BASE_URL    browser-reachable base URL for native admin
 */
export function listDialerTargets(): DialerTarget[] {
  const cfg = readVicidialConfig();
  if (!cfg.ok) return [];

  const serverIp = cfg.config.serverIp;
  const internal = trimTrailingSlash(
    process.env["VICIDIAL_ADMIN_INTERNAL_BASE_URL"] || `http://${serverIp}`,
  );
  const publicRaw = process.env["VICIDIAL_ADMIN_PUBLIC_BASE_URL"];

  return [
    {
      dialerId: "primary",
      label: `VICIdial · ${serverIp}`,
      isDefault: true,
      internalBaseUrl: internal,
      publicBaseUrl: publicRaw ? trimTrailingSlash(publicRaw) : null,
    },
  ];
}

export function resolveDialerTarget(dialerId?: string | null): DialerTarget | null {
  const targets = listDialerTargets();
  if (targets.length === 0) return null;
  if (dialerId) {
    const match = targets.find((t) => t.dialerId === dialerId);
    if (match) return match;
  }
  return targets.find((t) => t.isDefault) ?? targets[0]!;
}

let cached: { key: string; value: NativeAdminEntryPoint; at: number } | null = null;
const CACHE_TTL_MS = 5 * 60_000;

/**
 * Determines the native VICIdial administrative entry point for a dialer.
 *
 * Order:
 *  1. `VICIDIAL_ADMIN_PATH` when explicitly configured (no probing).
 *  2. Unauthenticated HTTP probe of known VICIdial admin paths against the
 *     internal base URL. A 200/401/403 response means the endpoint exists and is
 *     protected; redirects to a login screen also count as "exists".
 */
export async function discoverNativeAdminEntryPoint(
  dialerId?: string | null,
): Promise<NativeAdminEntryPoint> {
  const target = resolveDialerTarget(dialerId);
  if (!target) {
    return {
      dialerId: dialerId ?? "primary",
      path: null,
      publicUrl: null,
      source: "unknown",
      probeStatus: null,
      needsProxyConfiguration: false,
      message:
        "The VICIdial connection is not configured on this server, so the native administration entry point cannot be determined.",
    };
  }

  const cacheKey = `${target.dialerId}:${target.internalBaseUrl}:${target.publicBaseUrl ?? ""}`;
  if (cached && cached.key === cacheKey && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.value;
  }

  const configuredPath = process.env["VICIDIAL_ADMIN_PATH"];
  let path: string | null = null;
  let source: NativeAdminEntryPoint["source"] = "unknown";
  let probeStatus: number | null = null;

  if (configuredPath && configuredPath.startsWith("/")) {
    path = configuredPath;
    source = "configured";
  } else {
    for (const candidate of CANDIDATE_ADMIN_PATHS) {
      const status = await probe(`${target.internalBaseUrl}${candidate}`);
      if (status == null) continue;
      if (status === 200 || status === 401 || status === 403 || (status >= 300 && status < 400)) {
        path = candidate;
        source = "probed";
        probeStatus = status;
        break;
      }
    }
  }

  const publicUrl = path && target.publicBaseUrl ? `${target.publicBaseUrl}${path}` : null;
  const needsProxyConfiguration = Boolean(path) && !publicUrl;

  const value: NativeAdminEntryPoint = {
    dialerId: target.dialerId,
    path,
    publicUrl,
    source,
    probeStatus,
    needsProxyConfiguration,
    message: !path
      ? "The native administration interface could not be located on this dialer. Set VICIDIAL_ADMIN_PATH once the correct path is confirmed."
      : publicUrl
        ? "The native administration interface is reachable and requires its own VICIdial sign-in."
        : "The native administration interface was located on this dialer but is not yet published through the Artemis web server. A reverse-proxy (Apache) change is required.",
  };

  cached = { key: cacheKey, value, at: Date.now() };
  return value;
}

/** Unauthenticated existence probe. Sends no credentials, follows no redirects. */
async function probe(url: string): Promise<number | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
      headers: { "user-agent": "Artemis-admin-gateway-probe" },
    });
    return response.status;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Test seam — clears the discovery cache. */
export function __resetAdminEntryPointCache(): void {
  cached = null;
}
