import {
  DEFAULT_MANUSCRIPT_ATTACHMENT,
  normalizeManuscriptAttachment,
  type ManuscriptAttachmentConfig,
} from "@/lib/manuscript-attachment";
import { normalizeDeletedAt } from "@/lib/channel-delete";
import { isDeadlineInputField } from "@/lib/submission-deadline";
import {
  normalizeSubmissionType,
  type SubmissionTypeConfig,
} from "@/lib/submission-type";

export type { SubmissionTypeConfig };

export type { ManuscriptAttachmentConfig };

export type InputField = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "file";
  placeholder?: string;
};

export type OutputField = {
  key: string;
  label: string;
  template: string;
};

export type ChannelDTO = {
  id: string;
  name: string;
  /** 渠道收稿邮箱，仅后台配置，前台只读展示 */
  recipientEmail: string;
  manuscriptAttachment: ManuscriptAttachmentConfig;
  /** 征稿类型展示配置，仅输入区首行展示，不参与邮件模板 */
  submissionType: SubmissionTypeConfig;
  /** ISO 时间，非空表示已软删除，前台不展示 */
  deletedAt: string | null;
  inputSchema: InputField[];
  outputSchema: OutputField[];
  /** @deprecated 兼容旧数据，读取时会迁移到 outputSchema */
  outputTemplate?: string;
};

const RECIPIENT_FIELD_KEYS = new Set([
  "recipientEmail",
  "recipient_email",
  "收件人",
  "收件邮箱",
  "投稿邮箱",
  "收稿邮箱",
]);

const MANUSCRIPT_FIELD_PATTERN = /稿件|附件|上传|小说文件|manuscript|attachment/i;

export function isRecipientInputField(field: InputField) {
  const key = field.key.trim().toLowerCase();
  const label = field.label.trim();
  return (
    RECIPIENT_FIELD_KEYS.has(field.key) ||
    RECIPIENT_FIELD_KEYS.has(label) ||
    key === "recipientemail" ||
    key === "recipient_email"
  );
}

export function isManuscriptInputField(field: InputField) {
  return (
    field.type === "file" ||
    MANUSCRIPT_FIELD_PATTERN.test(field.key) ||
    MANUSCRIPT_FIELD_PATTERN.test(field.label)
  );
}

export function isDeadlineInputFieldInSchema(field: InputField) {
  return isDeadlineInputField(field.key, field.label);
}

/** 前台输入区展示的字段（排除收件邮箱、稿件上传、截止日期类字段） */
export function filterUserInputSchema(inputSchema: InputField[]) {
  return inputSchema.filter(
    (field) =>
      !isRecipientInputField(field) &&
      !isManuscriptInputField(field) &&
      !isDeadlineInputFieldInSchema(field),
  );
}

export function normalizeRecipientEmail(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const DEFAULT_OUTPUT_SCHEMA: OutputField[] = [
  {
    key: "subject",
    label: "邮件标题",
    template: "【投稿】《{{书名}}》 + {{字数}}字",
  },
  {
    key: "body",
    label: "邮件正文",
    template: "书名：{{书名}}\n主角：{{主角}}",
  },
];

export function normalizeInputSchema(inputSchema: unknown): InputField[] {
  if (!Array.isArray(inputSchema)) {
    return [];
  }

  return inputSchema
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }
      const field = item as Record<string, unknown>;
      const label = typeof field.label === "string" ? field.label.trim() : "";
      const key = typeof field.key === "string" ? field.key.trim() : "";
      if (!label || !key) {
        return null;
      }

      const type =
        field.type === "number" ||
        field.type === "textarea" ||
        field.type === "text" ||
        field.type === "file"
          ? field.type
          : "text";
      const placeholder = typeof field.placeholder === "string" ? field.placeholder : undefined;

      return {
        label,
        key,
        type,
        placeholder,
      } satisfies InputField;
    })
    .filter((item): item is InputField => Boolean(item));
}

export function buildFieldKey(label: string) {
  return label.trim().replace(/\s+/g, "_");
}

export function parseFieldLabels(linesText: string): InputField[] {
  return linesText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((label) => {
      const type = label.includes("梗概") || label.includes("简介") ? "textarea" : "text";
      return {
        key: buildFieldKey(label),
        label,
        type,
        placeholder: `请输入${label}`,
      } satisfies InputField;
    });
}

export function normalizeOutputSchema(
  outputSchema: unknown,
  legacyOutputTemplate?: string,
): OutputField[] {
  if (Array.isArray(outputSchema)) {
    const normalized = outputSchema
      .map((item) => {
        if (!item || typeof item !== "object") {
          return null;
        }
        const field = item as Record<string, unknown>;
        const key = typeof field.key === "string" ? field.key.trim() : "";
        const label = typeof field.label === "string" ? field.label.trim() : "";
        const template = typeof field.template === "string" ? field.template : "";
        if (!key || !label || !template.trim()) {
          return null;
        }
        return { key, label, template } satisfies OutputField;
      })
      .filter((item): item is OutputField => Boolean(item));

    if (normalized.length > 0) {
      return normalized;
    }
  }

  if (typeof legacyOutputTemplate === "string" && legacyOutputTemplate.trim()) {
    return [
      DEFAULT_OUTPUT_SCHEMA[0],
      { ...DEFAULT_OUTPUT_SCHEMA[1], template: legacyOutputTemplate.trim() },
    ];
  }

  return DEFAULT_OUTPUT_SCHEMA;
}

export function normalizeChannel(channel: Partial<ChannelDTO> & { id: string; name: string }): ChannelDTO {
  return {
    id: channel.id,
    name: channel.name,
    recipientEmail: normalizeRecipientEmail(channel.recipientEmail),
    manuscriptAttachment: normalizeManuscriptAttachment(channel.manuscriptAttachment),
    submissionType: normalizeSubmissionType(
      channel.submissionType,
      (channel as { submissionDeadline?: unknown }).submissionDeadline,
    ),
    deletedAt: normalizeDeletedAt(channel.deletedAt),
    inputSchema: filterUserInputSchema(normalizeInputSchema(channel.inputSchema)),
    outputSchema: normalizeOutputSchema(channel.outputSchema, channel.outputTemplate),
  };
}

export function renderOutputSchema(
  outputSchema: OutputField[],
  values: Record<string, string>,
): Record<string, string> {
  const rendered: Record<string, string> = {};
  for (const field of outputSchema) {
    rendered[field.key] = renderTemplate(field.template, values);
  }
  return rendered;
}

export function buildTemplateValues(
  channel: ChannelDTO | undefined,
  formValues: Record<string, string>,
): Record<string, string> {
  if (!channel) {
    return {};
  }

  const values: Record<string, string> = {};
  for (const field of channel.inputSchema ?? []) {
    const value = formValues[field.key] ?? "";
    values[field.key] = value;
    values[field.label] = value;
  }
  values.渠道名称 = channel.name;
  return values;
}

export function renderTemplate(template: string, values: Record<string, string>) {
  return template.replace(/\{\{\s*([^}]+)\s*\}\}/g, (_, token: string) => {
    const key = token.trim();
    return values[key] ?? "";
  });
}