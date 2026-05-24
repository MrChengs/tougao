import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import { isDatabaseMode } from "@/lib/data-source";
import { getPrisma } from "@/lib/prisma";
import { readTemplateStore, writeTemplateStore } from "@/lib/template-store";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    channelId?: string;
    inputData?: unknown;
    outputSubject?: string;
    outputBody?: string;
  };

  if (!body.channelId || !body.outputSubject || !body.outputBody || !body.inputData) {
    return NextResponse.json({ message: "参数不完整" }, { status: 400 });
  }

  if (isDatabaseMode()) {
    try {
      const prisma = getPrisma();
      const submission = await prisma.submission.create({
        data: {
          channelId: body.channelId,
          inputData: body.inputData,
          outputSubject: body.outputSubject,
          outputBody: body.outputBody,
        },
      });
      return NextResponse.json(submission, { status: 201 });
    } catch {
      return NextResponse.json({ message: "数据库写入失败，请检查 DATABASE_URL" }, { status: 503 });
    }
  }

  const store = await readTemplateStore();
  const submission = {
    id: randomUUID(),
    channelId: body.channelId,
    inputData: body.inputData,
    outputSubject: body.outputSubject,
    outputBody: body.outputBody,
    createdAt: new Date().toISOString(),
  };
  store.submissions.unshift(submission);
  await writeTemplateStore(store);

  return NextResponse.json(submission, { status: 201 });
}
