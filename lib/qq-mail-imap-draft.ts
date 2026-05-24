import { ImapFlow } from "imapflow";

import { buildQqMailEmlContent, type QqMailDraftPayload } from "@/lib/qq-mail-draft";

export type QqMailImapCredentials = {
  email: string;
  authCode: string;
};

async function resolveDraftMailbox(client: ImapFlow) {
  const mailboxes = await client.list();
  const draftMailbox = mailboxes.find(
    (mailbox) =>
      mailbox.specialUse === "\\Drafts" ||
      mailbox.path === "Drafts" ||
      mailbox.path === "草稿" ||
      mailbox.name === "Drafts" ||
      mailbox.name === "草稿",
  );
  return draftMailbox?.path ?? "Drafts";
}

export async function saveQqMailDraftViaImap(
  credentials: QqMailImapCredentials,
  payload: QqMailDraftPayload,
) {
  const email = credentials.email.trim();
  const authCode = credentials.authCode.trim();
  if (!email || !authCode) {
    throw new Error("QQ 邮箱或授权码不能为空");
  }

  const client = new ImapFlow({
    host: "imap.qq.com",
    port: 993,
    secure: true,
    auth: {
      user: email,
      pass: authCode,
    },
    logger: false,
  });

  const message = [
    `From: ${email}`,
    buildQqMailEmlContent({ ...payload, to: payload.to ?? "" }),
  ].join("\r\n");

  try {
    await client.connect();
    const draftMailbox = await resolveDraftMailbox(client);
    await client.append(draftMailbox, message, ["\\Draft", "\\Seen"]);
    return { mailbox: draftMailbox };
  } finally {
    await client.logout().catch(() => undefined);
  }
}
