/**
 * Only allow internal, single-slash redirects. Prevents an open redirect from
 * a crafted `next` query parameter.
 *
 * Backslashes are rejected because browsers can normalize `/\evil.example`
 * into a protocol-relative URL. Control characters are rejected as well.
 */
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = "/dashboard/administrator",
): string {
  if (!value) {
    return fallback;
  }

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return fallback;
  }

  return value;
}
