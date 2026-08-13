import type { EmailProviderId } from "@/services/email/contracts";

export type EmailProviderConfig = {
  clientId: string;
  clientSecret: string;
  tenant?: string;
};

export function emailBaseUrl(): string {
  const configured = process.env.ARTEMIS_PUBLIC_URL?.trim();
  if (!configured) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ARTEMIS_PUBLIC_URL is required for email OAuth in production");
    }
    return "http://localhost:3000";
  }
  const url = new URL(configured);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("ARTEMIS_PUBLIC_URL must use http or https");
  }
  return url.origin;
}

export function emailMessageIdDomain(): string {
  return new URL(emailBaseUrl()).hostname;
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
