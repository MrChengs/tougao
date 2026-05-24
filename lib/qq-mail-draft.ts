export type MailAttachment = {
  fileName: string;
  mimeType: string;
  contentBase64: string;
};

export type QqMailDraftPayload = {
  subject: string;
  body: string;
  to?: string;
  attachment?: MailAttachment;
};

function toBase64Utf8(text: string) {
  return btoa(unescape(encodeURIComponent(text)));
}

function encodeMimeHeader(text: string) {
  return `=?UTF-8?B?${toBase64Utf8(text)}?=`;
}

function wrapBase64Lines(base64: string) {
  return base64.replace(/.{1,76}/g, "$&\r\n").trim();
}

function buildTextPart(body: string) {
  return [
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64Lines(toBase64Utf8(body)),
  ].join("\r\n");
}

function buildAttachmentPart(attachment: MailAttachment) {
  const encodedName = encodeMimeHeader(attachment.fileName);
  return [
    `Content-Type: ${attachment.mimeType}; name="${encodedName}"`,
    "Content-Transfer-Encoding: base64",
    `Content-Disposition: attachment; filename="${encodedName}"`,
    "",
    wrapBase64Lines(attachment.contentBase64),
  ].join("\r\n");
}

/** RFC 822 邮件原文，用于 IMAP 写入草稿箱 */
export function buildQqMailEmlContent({ subject, body, to, attachment }: QqMailDraftPayload) {
  const date = new Date().toUTCString();
  const encodedSubject = encodeMimeHeader(subject);
  const headers = [`Date: ${date}`];
  if (to?.trim()) {
    headers.push(`To: ${to.trim()}`);
  }
  headers.push(`Subject: ${encodedSubject}`, "MIME-Version: 1.0", "X-Unsent: 1");

  if (!attachment) {
    return [...headers, buildTextPart(body)].join("\r\n");
  }

  const boundary = `----=_Tougao_${Date.now()}`;
  headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);

  const parts = [
    headers.join("\r\n"),
    "",
    `--${boundary}`,
    buildTextPart(body),
    "",
    `--${boundary}`,
    buildAttachmentPart(attachment),
    "",
    `--${boundary}--`,
  ];

  return parts.join("\r\n");
}

export function openQqMailDraftsPage() {
  window.open("https://wx.mail.qq.com/", "_blank", "noopener,noreferrer");
}

export function downloadQqMailEmlDraft(payload: QqMailDraftPayload, filename = "QQ邮箱草稿.eml") {
  const content = buildQqMailEmlContent(payload);
  const blob = new Blob([content], { type: "message/rfc822;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
