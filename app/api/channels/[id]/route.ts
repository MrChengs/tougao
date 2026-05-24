import { NextResponse } from "next/server";

import { isChannelDeleted, resolveDeletedAtForSave } from "@/lib/channel-delete";
import { isDatabaseMode } from "@/lib/data-source";
import { getPrisma } from "@/lib/prisma";
import { readTemplateStore, writeTemplateStore } from "@/lib/template-store";
import { normalizeManuscriptAttachment } from "@/lib/manuscript-attachment";
import {
  normalizeSubmissionType,
  submissionTypeToLegacyDeadline,
} from "@/lib/submission-type";
import {
  isValidEmail,
  normalizeChannel,
  normalizeInputSchema,
  normalizeOutputSchema,
  normalizeRecipientEmail,
} from "@/lib/template";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;
  const body = (await request.json()) as {
    name?: string;
    recipientEmail?: string;
    manuscriptAttachment?: unknown;
    submissionType?: unknown;
    submissionDeadline?: unknown;
    isDeleted?: boolean;
    inputSchema?: unknown;
    outputSchema?: unknown;
    outputTemplate?: string;
  };

  const inputSchema = normalizeInputSchema(body.inputSchema);
  const outputSchema = normalizeOutputSchema(body.outputSchema, body.outputTemplate);
  const recipientEmail = normalizeRecipientEmail(body.recipientEmail);
  const manuscriptAttachment = normalizeManuscriptAttachment(body.manuscriptAttachment);
  const submissionType = normalizeSubmissionType(body.submissionType, body.submissionDeadline);
  const submissionDeadline = submissionTypeToLegacyDeadline(submissionType);
  if (!body.name?.trim() || inputSchema.length === 0 || outputSchema.length === 0) {
    return NextResponse.json({ message: "参数不完整" }, { status: 400 });
  }
  if (!recipientEmail || !isValidEmail(recipientEmail)) {
    return NextResponse.json({ message: "请填写有效的收稿邮箱地址" }, { status: 400 });
  }

  if (isDatabaseMode()) {
    try {
      const prisma = getPrisma();
      const existing = await prisma.channel.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ message: "渠道不存在" }, { status: 404 });
      }

      const duplicated = await prisma.channel.findFirst({
        where: {
          name: body.name.trim(),
          deletedAt: null,
          NOT: { id },
        },
      });
      if (duplicated) {
        return NextResponse.json({ message: "渠道名称已存在" }, { status: 409 });
      }

      const deletedAt = resolveDeletedAtForSave(
        Boolean(body.isDeleted),
        existing.deletedAt?.toISOString() ?? null,
      );

      const updated = await prisma.channel.update({
        where: { id },
        data: {
          name: body.name.trim(),
          recipientEmail,
          manuscriptAttachment,
          submissionType,
          submissionDeadline,
          deletedAt,
          inputSchema,
          outputSchema,
        },
      });
      return NextResponse.json(normalizeChannel(updated));
    } catch {
      return NextResponse.json({ message: "数据库写入失败，请检查 DATABASE_URL" }, { status: 503 });
    }
  }

  const store = await readTemplateStore();
  const index = store.channels.findIndex((channel) => channel.id === id);
  if (index < 0) {
    return NextResponse.json({ message: "渠道不存在" }, { status: 404 });
  }

  const duplicated = store.channels.find(
    (channel) =>
      channel.name === body.name?.trim() && channel.id !== id && !isChannelDeleted(channel),
  );
  if (duplicated) {
    return NextResponse.json({ message: "渠道名称已存在" }, { status: 409 });
  }

  const current = store.channels[index];
  const updated = normalizeChannel({
    ...current,
    name: body.name.trim(),
    recipientEmail,
    manuscriptAttachment,
    submissionType,
    deletedAt: resolveDeletedAtForSave(Boolean(body.isDeleted), current.deletedAt),
    inputSchema,
    outputSchema,
  });
  store.channels[index] = updated;
  await writeTemplateStore(store);

  return NextResponse.json(updated);
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;

  if (isDatabaseMode()) {
    try {
      const prisma = getPrisma();
      const existing = await prisma.channel.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ message: "渠道不存在" }, { status: 404 });
      }
      if (existing.deletedAt) {
        return NextResponse.json(normalizeChannel(existing));
      }

      const updated = await prisma.channel.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
      return NextResponse.json(normalizeChannel(updated));
    } catch {
      return NextResponse.json({ message: "数据库写入失败，请检查 DATABASE_URL" }, { status: 503 });
    }
  }

  const store = await readTemplateStore();
  const index = store.channels.findIndex((channel) => channel.id === id);
  if (index < 0) {
    return NextResponse.json({ message: "渠道不存在" }, { status: 404 });
  }

  const current = store.channels[index];
  if (current.deletedAt) {
    return NextResponse.json(current);
  }

  const updated = normalizeChannel({
    ...current,
    deletedAt: new Date().toISOString(),
  });
  store.channels[index] = updated;
  await writeTemplateStore(store);

  return NextResponse.json(updated);
}
