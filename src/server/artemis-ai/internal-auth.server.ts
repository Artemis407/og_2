import { timingSafeEqual } from "node:crypto";

export function authorizeMediaGateway(request: Request): boolean {
  const expected = process.env["ARTEMIS_MEDIA_INTERNAL_TOKEN"] || "";
  const received = request.headers.get("x-artemis-media-token") || "";
  if (!expected || expected.length !== received.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}
