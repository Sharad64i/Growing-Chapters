import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

/**
 * Storage is accessed through this interface so Supabase Storage can be
 * swapped for S3 (or another provider) without touching feature code.
 * Implementations must never expose the service-role key to the browser.
 */
export const STORAGE_BUCKETS = [
  "avatars",
  "school-assets",
  "student-documents",
  "learning-resources",
] as const;

export type StorageBucket = (typeof STORAGE_BUCKETS)[number];

export type UploadInput = {
  bucket: StorageBucket;
  path: string;
  file: File | Blob;
  contentType?: string;
  upsert?: boolean;
};

export type UploadedObject = {
  bucket: StorageBucket;
  path: string;
  fullPath: string;
};

export interface StorageProvider {
  upload(input: UploadInput): Promise<UploadedObject>;
  createSignedUrl(
    bucket: StorageBucket,
    path: string,
    expiresInSeconds: number,
  ): Promise<string>;
  remove(bucket: StorageBucket, paths: string[]): Promise<void>;
}

export function createSupabaseStorageProvider(
  client: SupabaseClient<Database>,
): StorageProvider {
  return {
    async upload({ bucket, path, file, contentType, upsert = false }) {
      const { data, error } = await client.storage
        .from(bucket)
        .upload(path, file, {
          contentType,
          upsert,
          cacheControl: "3600",
        });

      if (error) {
        throw new Error(`Storage upload failed: ${error.message}`);
      }

      return {
        bucket,
        path: data.path,
        fullPath: data.fullPath,
      };
    },

    async createSignedUrl(bucket, path, expiresInSeconds) {
      const { data, error } = await client.storage
        .from(bucket)
        .createSignedUrl(path, expiresInSeconds);

      if (error) {
        throw new Error(`Could not create signed URL: ${error.message}`);
      }

      return data.signedUrl;
    },

    async remove(bucket, paths) {
      const { error } = await client.storage.from(bucket).remove(paths);

      if (error) {
        throw new Error(`Storage delete failed: ${error.message}`);
      }
    },
  };
}
