import Link from "next/link";
import { Download, ExternalLink, FileText, MonitorPlay, NotebookPen } from "lucide-react";

import { DeleteForm } from "@/components/shared/delete-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  STUDY_MATERIAL_TYPE_LABELS,
} from "@/features/study-materials/schemas/study-material";
import { deleteStudyMaterialAction } from "@/features/study-materials/server/actions";
import type { StudyMaterialRecord } from "@/features/study-materials/server/queries";
import { formatFileSize } from "@/lib/files";
import type { StudyMaterialType } from "@/types/database";

const TYPE_ICONS: Record<StudyMaterialType, typeof FileText> = {
  document: FileText,
  video: MonitorPlay,
  link: ExternalLink,
  note: NotebookPen,
};

type StudyMaterialListProps = {
  materials: StudyMaterialRecord[];
  editHref?: (material: StudyMaterialRecord) => string;
  emptyMessage?: string;
};

export function StudyMaterialList({
  materials,
  editHref,
  emptyMessage,
}: StudyMaterialListProps) {
  if (materials.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {emptyMessage ?? "No study material has been published yet."}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Material</TableHead>
            <TableHead>Class</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead>Added by</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {materials.map((material) => {
            const Icon = TYPE_ICONS[material.material_type];
            const isEditable = Boolean(editHref && material.canManage);

            return (
              <TableRow key={material.id}>
                <TableCell className="max-w-sm">
                  <div className="flex items-start gap-2">
                    <Icon
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium text-foreground">
                        {material.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {STUDY_MATERIAL_TYPE_LABELS[material.material_type]}
                        {material.file_size
                          ? ` · ${formatFileSize(material.file_size)}`
                          : ""}
                        {material.file_name ? ` · ${material.file_name}` : ""}
                      </p>
                      {material.description ? (
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {material.description}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="font-medium">{material.className}</div>
                  <div className="text-xs text-muted-foreground">
                    {material.sectionName ?? "All sections"}
                  </div>
                </TableCell>
                <TableCell>
                  {material.subjectName ?? (
                    <span className="text-muted-foreground">General</span>
                  )}
                </TableCell>
                <TableCell>{material.teacherName ?? "School"}</TableCell>
                <TableCell>
                  <Badge variant={material.published_at ? "default" : "outline"}>
                    {material.published_at ? "Published" : "Draft"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {material.external_url ? (
                      <Button asChild size="sm" variant="outline">
                        <Link
                          href={material.external_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="size-3.5" aria-hidden />
                          Open link
                        </Link>
                      </Button>
                    ) : material.storage_path ? (
                      <Button asChild size="sm" variant="outline">
                        <Link
                          href={`/files/study-material/${material.id}`}
                          prefetch={false}
                        >
                          <Download className="size-3.5" aria-hidden />
                          Download
                        </Link>
                      </Button>
                    ) : null}
                    {isEditable ? (
                      <Button asChild size="sm" variant="ghost">
                        <Link href={editHref!(material)}>Edit</Link>
                      </Button>
                    ) : null}
                    {isEditable ? (
                      <DeleteForm
                        action={deleteStudyMaterialAction}
                        id={material.id}
                        label="Delete"
                        confirmMessage={`Delete “${material.title}”? This also removes the uploaded file.`}
                      />
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
