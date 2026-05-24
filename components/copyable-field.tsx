"use client";

import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type CopyableFieldProps = {
  id: string;
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
  multiline?: boolean;
};

export function CopyableField({
  id,
  label,
  value,
  copied,
  onCopy,
  multiline = false,
}: CopyableFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative overflow-hidden rounded-lg border border-input bg-muted/40">
        {multiline ? (
          <Textarea
            id={id}
            value={value}
            readOnly
            className="min-h-28 resize-y border-0 bg-transparent pr-20 pt-11 shadow-none focus-visible:ring-0 sm:min-h-36 lg:min-h-40"
          />
        ) : (
          <div
            id={id}
            className={cn(
              "min-h-12 whitespace-pre-wrap p-2.5 pr-20 pt-11 text-sm leading-relaxed text-foreground",
            )}
          >
            {value}
          </div>
        )}
        <Button
          type="button"
          size="xs"
          className="absolute right-2 top-2 shadow-sm"
          onClick={onCopy}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {"\u590d\u5236"}
        </Button>
      </div>
    </div>
  );
}
