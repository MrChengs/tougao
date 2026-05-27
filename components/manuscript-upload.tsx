"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ManuscriptAttachmentConfig, ManuscriptFile } from "@/lib/manuscript-attachment";
import { formatFileSize } from "@/lib/manuscript-attachment";

type ManuscriptUploadProps = {
  config: ManuscriptAttachmentConfig;
  value: ManuscriptFile | null;
  error?: string;
  onChange: (file: ManuscriptFile | null) => void;
  onError: (message: string) => void;
};

export function ManuscriptUpload({ config, value, error, onChange, onError }: ManuscriptUploadProps) {
  if (!config.enabled) {
    return null;
  }

  const accept = config.accept;

  return (
    <div className="space-y-2">
      <Label htmlFor="manuscript-file">
        {config.label}
        {config.required ? <span className="text-red-500"> *</span> : null}
      </Label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          id="manuscript-file"
          type="file"
          accept={accept}
          className="cursor-pointer"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) {
              onChange(null);
              return;
            }
            const { validateManuscriptFile, fileToManuscript } = await import("@/lib/manuscript-attachment");
            const validationError = validateManuscriptFile(file, config);
            if (validationError) {
              onError(validationError);
              event.target.value = "";
              return;
            }
            onError("");
            onChange(await fileToManuscript(file));
          }}
        />
        {value ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange(null)}>
            <X className="mr-1 size-4" />
            移除
          </Button>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">
        支持 {accept.replace(/\./g, "").replace(/,/g, " / ")}，单文件不超过 {config.maxSizeMB}MB
      </p>
      {value ? (
        <p className="rounded-md border border-border bg-muted/50 px-3 py-2 text-xs text-foreground">
          已选择：{value.fileName}（{formatFileSize(value.size)}）
        </p>
      ) : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
