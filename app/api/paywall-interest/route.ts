import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type PaywallInterestRecord = {
  id: string;
  email: string;
  lockedCount: number;
  totalCount: number;
  createdAt: string;
};

const interestFilePath = path.join(process.cwd(), "paywall-interests.json");

async function readInterests(): Promise<PaywallInterestRecord[]> {
  try {
    const content = await readFile(interestFilePath, "utf-8");
    const trimmed = content.trim();
    if (!trimmed) {
      return [];
    }
    const parsed = JSON.parse(trimmed) as PaywallInterestRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function GET(request: Request) {
  const email = new URL(request.url).searchParams.get("email")?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ previewUnlocked: false });
  }

  const interests = await readInterests();
  const previewUnlocked = interests.some((item) => item.email.toLowerCase() === email);
  return NextResponse.json({ previewUnlocked });
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string;
    lockedCount?: number;
    totalCount?: number;
  };

  const email = body.email?.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ message: "邮箱格式不正确" }, { status: 400 });
  }

  const record: PaywallInterestRecord = {
    id: randomUUID(),
    email,
    lockedCount: Number(body.lockedCount) || 0,
    totalCount: Number(body.totalCount) || 0,
    createdAt: new Date().toISOString(),
  };

  const interests = await readInterests();
  interests.unshift(record);
  await writeFile(interestFilePath, JSON.stringify(interests, null, 2), "utf-8");

  return NextResponse.json({ ok: true, previewUnlocked: true }, { status: 201 });
}
