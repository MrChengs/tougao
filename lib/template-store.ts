import { access, copyFile, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { DEFAULT_MANUSCRIPT_ATTACHMENT } from "@/lib/manuscript-attachment";
import {
  DEFAULT_OUTPUT_SCHEMA,
  normalizeChannel,
  type ChannelDTO,
} from "@/lib/template";

export type SubmissionRecord = {
  id: string;
  channelId: string;
  inputData: unknown;
  outputSubject: string;
  outputBody: string;
  createdAt: string;
};

type TemplateStore = {
  channels: ChannelDTO[];
  submissions: SubmissionRecord[];
};

const defaultStore: TemplateStore = {
  channels: [
    {
      id: "default-zhihu",
      name: "知乎盐选",
      recipientEmail: "",
      manuscriptAttachment: DEFAULT_MANUSCRIPT_ATTACHMENT,
      submissionType: {
        label: "征稿类型",
        mode: "ongoing",
        ongoingText: "长期征稿",
        deadline: null,
      },
      deletedAt: null,
      inputSchema: [
        { key: "书名", label: "书名", type: "text", placeholder: "请输入书名" },
        { key: "主角", label: "主角", type: "text", placeholder: "请输入主角名字" },
      ],
      outputSchema: DEFAULT_OUTPUT_SCHEMA,
    },
  ],
  submissions: [],
};

const templateFilePath = path.join(process.cwd(), "template.json");
const templateBackupPath = path.join(process.cwd(), "template.backup.json");

export async function readTemplateStore() {
  try {
    const fileContent = await readFile(templateFilePath, "utf-8");
    const parsed = JSON.parse(fileContent) as Partial<TemplateStore>;
    const channels = Array.isArray(parsed.channels)
      ? parsed.channels
          .filter((channel): channel is ChannelDTO & { id: string; name: string } => {
            return Boolean(channel && typeof channel === "object" && channel.id && channel.name);
          })
          .map((channel) => normalizeChannel(channel))
      : [];

    return {
      channels,
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
    } satisfies TemplateStore;
  } catch {
    await writeTemplateStore(defaultStore);
    return defaultStore;
  }
}

export async function writeTemplateStore(store: TemplateStore) {
  try {
    await access(templateFilePath);
    await copyFile(templateFilePath, templateBackupPath);
  } catch {
    // Ignore backup failures for first-write scenario.
  }
  await writeFile(templateFilePath, JSON.stringify(store, null, 2), "utf-8");
}
