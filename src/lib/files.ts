/**
 * Pure file helpers shared by server actions and client forms. Kept free of
 * `server-only` imports so the upload form can format sizes and limits without
 * pulling privileged storage code into the browser bundle.
 */

/** Must match the bucket limits in `20261207090200_storage_buckets.sql`. */
export const MAX_UPLOAD_BYTES = 26214400;

export const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

const ALLOWED_TYPES = new Set<string>([
  ...ALLOWED_DOCUMENT_TYPES,
  ...ALLOWED_VIDEO_TYPES,
]);

export type UploadKind = "document" | "video";

export function isAllowedMimeType(
  kind: UploadKind,
  mimeType: string,
): boolean {
  if (!ALLOWED_TYPES.has(mimeType)) return false;
  if (kind === "video") {
    return (ALLOWED_VIDEO_TYPES as readonly string[]).includes(mimeType);
  }

  return (ALLOWED_DOCUMENT_TYPES as readonly string[]).includes(mimeType);
}

/**
 * Storage object keys are limited to a predictable charset so a crafted file
 * name cannot escape its prefix or collide with another tenant's objects.
 */
export function sanitiseFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? "file";
  const cleaned = base
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+/, "");

  return cleaned.length > 0 ? cleaned.slice(0, 120) : "file";
}

export function buildStoragePath(
  parts: readonly string[],
  fileName: string,
): string {
  const prefix = parts
    .map((part) => part.replace(/[^a-zA-Z0-9_-]/g, ""))
    .filter(Boolean)
    .join("/");

  return `${prefix}/${crypto.randomUUID()}-${sanitiseFileName(fileName)}`;
}

export type StoredUpload = {
  path: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
};

export function describeUpload(file: File, path: string): StoredUpload {
  return {
    path,
    fileName: sanitiseFileName(file.name),
    fileSize: file.size,
    mimeType: file.type || "application/octet-stream",
  };
}

export function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "";

  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;

  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }

  const rounded =
    value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1);

  return `${rounded} ${units[unit]}`;
}
