import { getStudyMaterialDownload } from "@/features/study-materials/server/queries";
import { createSupabaseStorageProvider } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";

const SIGNED_URL_TTL_SECONDS = 60 * 10;

/**
 * Signed download endpoint for study material.
 *
 * Keeping signed URLs out of the rendered page means a link always mints a
 * fresh URL and can never outlive the permission check. The lookup runs with
 * the caller's session, so a material they cannot see resolves to 404.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ materialId: string }> },
) {
  const { materialId } = await params;
  const target = await getStudyMaterialDownload(materialId);

  if (!target) {
    return new Response("Not found", { status: 404 });
  }

  const storage = createSupabaseStorageProvider(createAdminClient());

  try {
    const url = await storage.createSignedUrl(
      "learning-resources",
      target.storagePath,
      SIGNED_URL_TTL_SECONDS,
    );

    return Response.redirect(url, 302);
  } catch (error) {
    console.error("[study-materials] Signed URL failed", error);
    return new Response("The file is temporarily unavailable", { status: 503 });
  }
}
