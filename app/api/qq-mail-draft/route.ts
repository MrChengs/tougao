import { NextResponse } from "next/server";

import { saveQqMailDraftViaImap } from "@/lib/qq-mail-imap-draft";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string;
    authCode?: string;
    subject?: string;
    body?: string;
    to?: string;
    attachment?: {
      fileName?: string;
      mimeType?: string;
      contentBase64?: string;
    };
  };

  const email = body.email?.trim();
  const authCode = body.authCode?.trim();
  const subject = body.subject?.trim();
  const content = body.body?.trim();

  if (!email || !authCode) {
    return NextResponse.json({ message: "请填写 QQ 邮箱与授权码" }, { status: 400 });
  }
  if (!subject || !content) {
    return NextResponse.json({ message: "邮件标题与正文不能为空" }, { status: 400 });
  }

  try {
    const attachment = body.attachment;
    const hasAttachment =
      attachment?.fileName?.trim() &&
      attachment?.contentBase64?.trim() &&
      attachment?.mimeType?.trim();

    const result = await saveQqMailDraftViaImap(
      { email, authCode },
      {
        subject,
        body: content,
        to: body.to?.trim(),
        attachment: hasAttachment
          ? {
              fileName: attachment!.fileName!.trim(),
              mimeType: attachment!.mimeType!.trim(),
              contentBase64: attachment!.contentBase64!.trim(),
            }
          : undefined,
      },
    );
    return NextResponse.json({ ok: true, mailbox: result.mailbox });
  } catch (error) {
    const message = error instanceof Error ? error.message : "保存草稿失败";
    const hint =
      message.includes("auth") || message.includes("AUTH")
        ? "授权失败，请确认已开启 IMAP 并使用 QQ 邮箱授权码（不是 QQ 密码）"
        : message;
    return NextResponse.json({ message: hint }, { status: 503 });
  }
}
