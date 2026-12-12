"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";

type Sheet = { id: string; kind: "original" | "checked"; file_name: string; mime_type: string | null; page_count: number | null };
type Page = { id: string; answer_sheet_id: string; page_number: number; rotation_degrees: number };

export function AnswerScriptViewer({ sheets, pages }: { sheets: Sheet[]; pages: Page[] }) {
  const original = sheets.find((s) => s.kind === "original") ?? null;
  const checked = sheets.find((s) => s.kind === "checked") ?? null;
  const [mode, setMode] = useState<"original" | "checked">(checked ? "checked" : "original");
  const activeSheet = mode === "checked" ? checked ?? original : original ?? checked;
  const activePages = useMemo(() => pages.filter((p) => p.answer_sheet_id === activeSheet?.id).sort((a, b) => a.page_number - b.page_number), [pages, activeSheet?.id]);
  const [pageIndex, setPageIndex] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);

  const page = activePages[pageIndex] ?? null;
  const totalPages = activePages.length || activeSheet?.page_count || 0;
  const canPrev = pageIndex > 0;
  const canNext = pageIndex < Math.max(totalPages - 1, 0);

  const src = activeSheet ? `/files/exam-answer-sheet/${activeSheet.id}#page=${(page?.page_number ?? pageIndex + 1)}` : null;
  const isPdf = (activeSheet?.mime_type ?? "").includes("pdf") || (activeSheet?.file_name ?? "").toLowerCase().endsWith(".pdf");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={mode === "original" ? "default" : "outline"} size="sm" onClick={() => { setMode("original"); setPageIndex(0); }} disabled={!original}>Original</Button>
        <Button type="button" variant={mode === "checked" ? "default" : "outline"} size="sm" onClick={() => { setMode("checked"); setPageIndex(0); }} disabled={!checked}>Checked copy</Button>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setZoom((z) => Math.max(50, z - 10))}>Zoom -</Button>
          <span className="self-center text-xs text-muted-foreground w-12 text-center">{zoom}%</span>
          <Button type="button" variant="outline" size="sm" onClick={() => setZoom((z) => Math.min(200, z + 10))}>Zoom +</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setRotation((r) => (r + 90) % 360)}>Rotate</Button>
        </div>
      </div>

      {!activeSheet ? (
        <p className="text-sm text-muted-foreground">No answer sheet uploaded for this result.</p>
      ) : (
        <>
          <div className="overflow-auto rounded-lg border border-border bg-muted/20 p-2 min-h-[420px]">
            <div style={{ transform: `scale(${zoom / 100}) rotate(${rotation + (page?.rotation_degrees ?? 0)}deg)`, transformOrigin: "top left", width: `${10000 / zoom}%` }}>
              {isPdf ? (
                <iframe title="Answer script" src={src ?? undefined} className="w-full min-h-[70vh] rounded bg-white" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src ?? ""} alt={`${mode} answer sheet page ${(page?.page_number ?? pageIndex + 1)}`} className="max-w-full rounded bg-white" />
              )}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <Button type="button" variant="outline" size="sm" onClick={() => setPageIndex((p) => Math.max(0, p - 1))} disabled={!canPrev}>Previous page</Button>
            <span className="text-muted-foreground">Page {Math.min(pageIndex + 1, Math.max(totalPages, 1))} of {Math.max(totalPages, 1)}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => setPageIndex((p) => p + 1)} disabled={!canNext}>Next page</Button>
          </div>
          <p className="text-xs text-muted-foreground">Viewing: {activeSheet.file_name}. For PDFs, browser controls also support page navigation.</p>
        </>
      )}
    </div>
  );
}
