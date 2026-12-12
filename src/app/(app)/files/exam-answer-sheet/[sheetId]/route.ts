import { getAnswerSheetDownload } from "@/features/examinations/server/evaluation-queries";
import { createSupabaseStorageProvider } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";

const SIGNED_URL_TTL_SECONDS = 60 * 10;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sheetId: string }> },
) {
  const { sheetId } = await params;
  const target = await getAnswerSheetDownload(sheetId);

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
    console.error("[exam-eval] Signed URL failed", error);
    return new Response("The file is temporarily unavailable", { status: 503 });
  }
}