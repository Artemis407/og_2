import type { EmailProviderId } from "@/services/email/contracts";

export type EmailProviderConfig = {
  clientId: string;
  clientSecret: string;
  tenant?: string;
};

export function emailBaseUrl(): string {
  return (process.env.ARTEMIS_PUBLIC_URL || "https://myartemis.dev").replace(/\/$/, "");
}

export function readEmailProviderConfig(provider: EmailProviderId): EmailProviderConfig {
  if (provider === "google") {
    const clientId = process.env.GOOGLE_EMAIL_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_EMAIL_CLIENT_SECRET;
    if (!clientId || !clientSecret) throw new Error("Google email connection is not configured");
    return { clientId, clientSecret };
  }
  const clientId = process.env.MICROSOFT_EMAIL_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_EMAIL_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Microsoft email connection is not configured");
  return { clientId, clientSecret, tenant: process.env.MICROSOFT_EMAIL_TENANT || "common" };
}

export function emailProviderAvailability() {
  return {
    google: Boolean(process.env.GOOGLE_EMAIL_CLIENT_ID && process.env.GOOGLE_EMAIL_CLIENT_SECRET),
    microsoft: Boolean(
      process.env.MICROSOFT_EMAIL_CLIENT_ID && process.env.MICROSOFT_EMAIL_CLIENT_SECRET,
    ),
  };
}
