export function consumeEmailOAuthFeedback(search: string): {
  success?: string;
  error?: string;
  cleanedSearch: string;
} {
  const params = new URLSearchParams(search);
  const connected = params.get("emailConnected");
  const error = params.get("emailError") ?? undefined;
  params.delete("emailConnected");
  params.delete("emailError");
  const rest = params.toString();
  return {
    success: connected ? "Google account connected successfully." : undefined,
    error,
    cleanedSearch: rest ? `?${rest}` : "",
  };
}
