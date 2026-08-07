/**
 * VICIdial user-group campaign permission parsing.
 *
 * VICIdial stores `vicidial_user_groups.allowed_campaigns` as a whitespace /
 * dash padded token list, e.g. `" -ALL-CAMPAIGNS- - - "`. The sentinel
 * `-ALL-CAMPAIGNS-` (with its surrounding dashes) means "every campaign".
 * Any other tokens are literal campaign ids.
 */

const ALL_CAMPAIGNS_SENTINEL = "ALL-CAMPAIGNS";

/** Strips VICIdial padding dashes and whitespace from a raw token. */
function normalizeToken(token: string): string {
  return token.trim().replace(/^-+/, "").replace(/-+$/, "").trim();
}

/**
 * Splits the raw stored value into meaningful tokens. Padding tokens (`-`,
 * `- -`, empty) are discarded; the all-campaigns sentinel is preserved as
 * `-ALL-CAMPAIGNS-` so downstream diagnostics can still see it.
 */
export function parseAllowedCampaigns(raw: string | null | undefined): string[] {
  return (raw ?? "")
    .split(/[\s,]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0 && /[^-]/.test(token));
}

/** True when the group carries the `-ALL-CAMPAIGNS-` sentinel in any padding form. */
export function hasAllCampaignsSentinel(allowedCampaignIds: readonly string[]): boolean {
  return allowedCampaignIds.some(
    (token) => normalizeToken(token).toUpperCase() === ALL_CAMPAIGNS_SENTINEL,
  );
}

/**
 * User-group level permission check. An empty list is treated as unrestricted
 * (VICIdial default), the sentinel grants everything, otherwise the campaign id
 * must be listed explicitly.
 */
export function isCampaignAllowedByUserGroup(
  allowedCampaignIds: readonly string[],
  campaignId: string,
): boolean {
  if (allowedCampaignIds.length === 0) return true;
  if (hasAllCampaignsSentinel(allowedCampaignIds)) return true;
  const target = normalizeToken(campaignId).toUpperCase();
  return allowedCampaignIds.some((token) => normalizeToken(token).toUpperCase() === target);
}
