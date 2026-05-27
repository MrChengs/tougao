import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import { filterActiveChannels, isChannelDeleted } from "@/lib/channel-delete";
import { isDatabaseMode } from "@/lib/data-source";
import { getPrisma } from "@/lib/prisma";
import { readTemplateStore, writeTemplateStore } from "@/lib/template-store";
import { DEFAULT_MANUSCRIPT_ATTACHMENT, normalizeManuscriptAttachment } from "@/lib/manuscript-attachment";
import {
  normalizeSubmissionType,
  submissionTypeToLegacyDeadline,
} from "@/lib/submission-type";
import {
  DEFAULT_OUTPUT_SCHEMA,
  isValidEmail,
  normalizeChannel,
  normalizeInputSchema,
  normalizeOutputSchema,
  normalizeRecipientEmail,
  parseFieldLabels,
} from "@/lib/template";

function listChannelsResponse(channels: ReturnType<typeof normalizeChannel>[], includeDeleted: boolean) {
  return NextResponse.json(includeDeleted ? channels : filterActiveChannels(channels));
}

export async function GET(request: Request) {
  const includeDeleted = new URL(request.url).searchParams.get("includeDeleted") === "true";

  if (isDatabaseMode()) {
    try {
      const prisma = getPrisma();
      const channels = await prisma.channel.findMany({ orderBy: { createdAt: "asc" } });
      if (channels.length === 0) {
        const seeded = await prisma.channel.create({
          data: {
            name: "知乎盐选",
            recipientEmail: "",
            manuscriptAttachment: DEFAULT_MANUSCRIPT_ATTACHMENT,
            inputSchema: parseFieldLabels("书名\n主角\n字数"),
            outputSchema: DEFAULT_OUTPUT_SCHEMA,
          },
        });
        return NextResponse.json([normalizeChannel(seeded)]);
      }

      return listChannelsResponse(channels.map((channel) => normalizeChannel(channel)), includeDeleted);
    } catch {
      return NextResponse.json({ message: "数据库模式不可用，请检查 DATABASE_URL" }, { status: 503 });
    }
  }

  const store = await readTemplateStore();
  if (store.channels.length === 0) {
    store.channels.push(
      normalizeChannel({
        id: "default-zhihu",
        name: "知乎盐选",
        recipientEmail: "",
        manuscriptAttachment: DEFAULT_MANUSCRIPT_ATTACHMENT,
        submissionType: { label: "征稿类型", mode: "ongoing", ongoingText: "长期征稿", deadline: null },
        deletedAt: null,
        inputSchema: parseFieldLabels("书名\n主角\n字数"),
        outputSchema: DEFAULT_OUTPUT_SCHEMA,
      }),
    );
    await writeTemplateStore(store);
  }

  return listChannelsResponse(store.channels, includeDeleted);
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    name?: string;
    recipientEmail?: string;
    manuscriptAttachment?: unknown;
    submissionType?: unknown;
    submissionDeadline?: unknown;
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
      const duplicated = await prisma.channel.findFirst({
        where: { name: body.name.trim(), deletedAt: null },
      });
      if (duplicated) {
        return NextResponse.json({ message: "渠道名称已存在" }, { status: 409 });
      }

      const channel = await prisma.channel.create({
        data: {
          name: body.name.trim(),
          recipientEmail,
          manuscriptAttachment,
          submissionType,
          submissionDeadline,
          inputSchema,
          outputSchema,
        },
      });
      return NextResponse.json(normalizeChannel(channel), { status: 201 });
    } catch {
      return NextResponse.json({ message: "数据库写入失败，请检查 DATABASE_URL" }, { status: 503 });
    }
  }

  const store = await readTemplateStore();
  const duplicated = store.channels.find(
    (item) => item.name === body.name?.trim() && !isChannelDeleted(item),
  );
  if (duplicated) {
    return NextResponse.json({ message: "渠道名称已存在" }, { status: 409 });
  }

  const channel = normalizeChannel({
    id: randomUUID(),
    name: body.name.trim(),
    recipientEmail,
    manuscriptAttachment,
    submissionType,
    deletedAt: null,
    inputSchema,
    outputSchema,
  });

  store.channels.push(channel);
  await writeTemplateStore(store);

  return NextResponse.json(channel, { status: 201 });
}
