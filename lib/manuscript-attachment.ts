export type ManuscriptAttachmentConfig = {
  enabled: boolean;
  required: boolean;
  label: string;
  /** 如 ".doc,.docx,.pdf,.txt" */
  accept: string;
  maxSizeMB: number;
};

export type ManuscriptFile = {
  fileName: string;
  mimeType: string;
  size: number;
  contentBase64: string;
};

export const DEFAULT_MANUSCRIPT_ATTACHMENT: ManuscriptAttachmentConfig = {
  enabled: true,
  required: true,
  label: "\u5c0f\u8bf4\u7a3f\u4ef6",
  accept: ".doc,.docx,.pdf,.txt",
  maxSizeMB: 20,
};

const EXTENSION_MIME: Record<string, string> = {
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
};

export function normalizeManuscriptAttachment(value: unknown): ManuscriptAttachmentConfig {
  if (!value || typeof value !== "object") {
    return DEFAULT_MANUSCRIPT_ATTACHMENT;
  }
  const config = value as Record<string, unknown>;
  return {
    enabled: config.enabled !== false,
    required: config.required !== false,
    label:
      typeof config.label === "string" && config.label.trim()
        ? config.label.trim()
        : DEFAULT_MANUSCRIPT_ATTACHMENT.label,
    accept:
      typeof config.accept === "string" && config.accept.trim()
        ? config.accept.trim()
        : DEFAULT_MANUSCRIPT_ATTACHMENT.accept,
    maxSizeMB:
      typeof config.maxSizeMB === "number" && config.maxSizeMB > 0
        ? config.maxSizeMB
        : DEFAULT_MANUSCRIPT_ATTACHMENT.maxSizeMB,
  };
}

export function getAcceptedExtensions(accept: string) {
  return accept
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.startsWith("."));
}

export function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

export function isAllowedManuscriptFile(fileName: string, accept: string) {
  const extension = getFileExtension(fileName);
  const allowed = getAcceptedExtensions(accept);
  return allowed.length === 0 || allowed.includes(extension);
}

export function getManuscriptMimeType(fileName: string) {
  return EXTENSION_MIME[getFileExtension(fileName)] ?? "application/octet-stream";
}

export function validateManuscriptFile(
  file: File,
  config: ManuscriptAttachmentConfig,
): string | null {
  if (!isAllowedManuscriptFile(file.name, config.accept)) {
    return `\u4ec5\u652f\u6301 ${config.accept.replace(/\./g, "").replace(/,/g, " / ")} \u683c\u5f0f`;
  }
  const maxBytes = config.maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return `\u6587\u4ef6\u4e0d\u80fd\u8d85\u8fc7 ${config.maxSizeMB}MB`;
  }
  return null;
}

export async function fileToManuscript(file: File): Promise<ManuscriptFile> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return {
    fileName: file.name,
    mimeType: getManuscriptMimeType(file.name),
    size: file.size,
    contentBase64: btoa(binary),
  };
}

export function formatFileSize(size: number) {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
