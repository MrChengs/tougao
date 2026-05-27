"use client";

import type { SubmissionTypeConfig } from "@/lib/submission-type";
import { getSubmissionTypeDisplayValue, isSubmissionTypePassed } from "@/lib/submission-type";

type ChannelSubmissionTypeFieldProps = {
  config: SubmissionTypeConfig;
};

export function ChannelSubmissionTypeField({ config }: ChannelSubmissionTypeFieldProps) {
  const valueText = getSubmissionTypeDisplayValue(config);
  const passed = isSubmissionTypePassed(config);

  return (
    <div className="space-y-1">
      <p className={`text-sm leading-relaxed ${passed ? "text-amber-800" : "text-foreground"}`}>
        <span className="font-medium text-muted-foreground">{config.label}：</span>
        {valueText}
      </p>
      {passed ? (
        <p className="text-xs text-amber-800">已过征稿截止日期，生成邮箱草稿时将提示确认。</p>
      ) : null}
    </div>
  );
}
