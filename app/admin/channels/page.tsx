"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Pencil, Plus } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_MANUSCRIPT_ATTACHMENT,
  type ManuscriptAttachmentConfig,
} from "@/lib/manuscript-attachment";
import { isChannelDeleted } from "@/lib/channel-delete";
import type { ChannelDTO, InputField, OutputField } from "@/lib/template";
import { DEFAULT_OUTPUT_SCHEMA, isValidEmail, parseFieldLabels } from "@/lib/template";

function schemaToLines(schema: InputField[]) {
  return schema.map((field) => field.label).join("\n");
}

function getOutputTemplate(schema: OutputField[], key: string, fallback: string) {
  return schema.find((field) => field.key === key)?.template ?? fallback;
}

export default function ChannelManagePage() {
  const [channels, setChannels] = useState<ChannelDTO[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [fieldLines, setFieldLines] = useState("\u4e66\u540d\n\u4e3b\u89d2\n\u5b57\u6570");
  const [subjectTemplate, setSubjectTemplate] = useState(DEFAULT_OUTPUT_SCHEMA[0].template);
  const [bodyTemplate, setBodyTemplate] = useState(DEFAULT_OUTPUT_SCHEMA[1].template);
  const [manuscriptAttachment, setManuscriptAttachment] = useState<ManuscriptAttachmentConfig>(
    DEFAULT_MANUSCRIPT_ATTACHMENT,
  );
  const [submissionTypeLabel, setSubmissionTypeLabel] = useState("????");
  const [submissionOngoingText, setSubmissionOngoingText] = useState("????");
  const [isLongTermSubmission, setIsLongTermSubmission] = useState(true);
  const [submissionDeadlineDate, setSubmissionDeadlineDate] = useState("");
  const [isChannelDeletedFlag, setIsChannelDeletedFlag] = useState(false);
  const [saving, setSaving] = useState(false);

  const modeText = useMemo(() => (editingId ? "\u7f16\u8f91\u6e20\u9053" : "\u65b0\u589e\u6e20\u9053"), [editingId]);

  const reloadChannels = async () => {
    const response = await fetch("/api/channels?includeDeleted=true", { cache: "no-store" });
    const data = (await response.json()) as ChannelDTO[];
    setChannels(data);
  };

  useEffect(() => {
    fetch("/api/channels?includeDeleted=true", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: ChannelDTO[]) => setChannels(data));
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setRecipientEmail("");
    setFieldLines("\u4e66\u540d\n\u4e3b\u89d2\n\u5b57\u6570");
    setSubjectTemplate(DEFAULT_OUTPUT_SCHEMA[0].template);
    setBodyTemplate(DEFAULT_OUTPUT_SCHEMA[1].template);
    setManuscriptAttachment(DEFAULT_MANUSCRIPT_ATTACHMENT);
    setSubmissionTypeLabel("????");
    setSubmissionOngoingText("????");
    setIsLongTermSubmission(true);
    setSubmissionDeadlineDate("");
    setIsChannelDeletedFlag(false);
  };

  const handleEdit = (channel: ChannelDTO) => {
    setEditingId(channel.id);
    setName(channel.name);
    setRecipientEmail(channel.recipientEmail ?? "");
    setFieldLines(schemaToLines(channel.inputSchema ?? []));
    setSubjectTemplate(
      getOutputTemplate(channel.outputSchema, "subject", DEFAULT_OUTPUT_SCHEMA[0].template),
    );
    setBodyTemplate(getOutputTemplate(channel.outputSchema, "body", DEFAULT_OUTPUT_SCHEMA[1].template));
    setManuscriptAttachment(channel.manuscriptAttachment ?? DEFAULT_MANUSCRIPT_ATTACHMENT);
    const submissionType = channel.submissionType;
    setSubmissionTypeLabel(submissionType?.label ?? "????");
    setSubmissionOngoingText(submissionType?.ongoingText ?? "????");
    if (submissionType?.mode === "deadline" && submissionType.deadline) {
      setIsLongTermSubmission(false);
      setSubmissionDeadlineDate(submissionType.deadline);
    } else {
      setIsLongTermSubmission(true);
      setSubmissionDeadlineDate("");
    }
    setIsChannelDeletedFlag(isChannelDeleted(channel));
  };

  const handleSubmit = async () => {
    const inputSchema = parseFieldLabels(fieldLines);
    if (
      !name.trim() ||
      !recipientEmail.trim() ||
      !isValidEmail(recipientEmail.trim()) ||
      inputSchema.length === 0 ||
      !subjectTemplate.trim() ||
      !bodyTemplate.trim() ||
      (!isLongTermSubmission && !submissionDeadlineDate)
    ) {
      return;
    }

    setSaving(true);
    const payload = {
      name: name.trim(),
      recipientEmail: recipientEmail.trim(),
      manuscriptAttachment,
      submissionType: {
        label: submissionTypeLabel.trim() || "????",
        mode: isLongTermSubmission ? "ongoing" : "deadline",
        ongoingText: submissionOngoingText.trim() || "????",
        deadline: isLongTermSubmission ? null : submissionDeadlineDate,
      },
      isDeleted: isChannelDeletedFlag,
      inputSchema,
      outputSchema: [
        { key: "subject", label: "\u90ae\u4ef6\u6807\u9898", template: subjectTemplate.trim() },
        { key: "body", label: "\u90ae\u4ef6\u6b63\u6587", template: bodyTemplate.trim() },
      ],
    };

    if (editingId) {
      await fetch(`/api/channels/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetch("/api/channels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }

    await reloadChannels();
    resetForm();
    setSaving(false);
  };

  return (
    <main className="min-h-screen bg-muted p-4 md:p-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 md:gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">{"\u6e20\u9053\u7ba1\u7406"}</h1>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeft className="mr-2 size-4" />
            {"\u8fd4\u56de\u9996\u9875"}
          </Link>
        </div>

        <div className="grid gap-4 md:gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">{modeText}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="channel-name">{"\u6e20\u9053\u540d\u79f0"}</Label>
                <Input
                  id="channel-name"
                  placeholder={"\u4f8b\u5982\uff1a\u77e5\u4e4e\u76d0\u9009"}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="recipient-email">{"\u6536\u7a3f\u90ae\u7bb1"}</Label>
                <Input
                  id="recipient-email"
                  type="email"
                  placeholder="editor@example.com"
                  value={recipientEmail}
                  onChange={(event) => setRecipientEmail(event.target.value)}
                />
                <p className="text-xs text-slate-500">
                  {"\u524d\u53f0\u4e0d\u53ef\u7f16\u8f91\uff0c\u751f\u6210\u90ae\u4ef6\u8349\u7a3f\u65f6\u81ea\u52a8\u586b\u5165\u6536\u4ef6\u4eba"}
                </p>
              </div>

              <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-medium">{"\u5f81\u7a3f\u7c7b\u578b"}</p>
                <div className="space-y-2">
                  <Label htmlFor="submission-type-label">{"\u5c55\u793a\u6807\u7b7e"}</Label>
                  <Input
                    id="submission-type-label"
                    placeholder={"\u5f81\u7a3f\u7c7b\u578b"}
                    value={submissionTypeLabel}
                    onChange={(event) => setSubmissionTypeLabel(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="submission-ongoing-text">{"\u957f\u671f\u5f81\u7a3f\u6587\u6848"}</Label>
                  <Input
                    id="submission-ongoing-text"
                    placeholder={"\u957f\u671f\u5f81\u7a3f"}
                    value={submissionOngoingText}
                    onChange={(event) => setSubmissionOngoingText(event.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={isLongTermSubmission}
                    onChange={(event) => {
                      setIsLongTermSubmission(event.target.checked);
                      if (event.target.checked) {
                        setSubmissionDeadlineDate("");
                      }
                    }}
                  />
                  {"\u957f\u671f\u5f81\u7a3f\uff08\u65e0\u622a\u6b62\u65e5\u671f\uff09"}
                </label>
                {!isLongTermSubmission ? (
                  <div className="space-y-2">
                    <Label htmlFor="submission-deadline">{"\u622a\u6b62\u65e5\u671f"}</Label>
                    <Input
                      id="submission-deadline"
                      type="date"
                      value={submissionDeadlineDate}
                      onChange={(event) => setSubmissionDeadlineDate(event.target.value)}
                    />
                  </div>
                ) : null}
                <p className="text-xs text-slate-500">
                  {"\u524d\u53f0\u9996\u884c\u4ee5\u300c\u6807\u7b7e\uff1a\u503c\u300d\u5c55\u793a\uff0c\u4e0d\u53c2\u4e0e\u751f\u6210\u7ed3\u679c\uff1b\u8fc7\u671f\u540e\u751f\u6210\u8349\u7a3f\u4f1a\u63d0\u9192"}
                </p>
              </div>

              <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-medium">{"\u5c0f\u8bf4\u9644\u4ef6"}</p>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={manuscriptAttachment.enabled}
                    onChange={(event) =>
                      setManuscriptAttachment((prev) => ({ ...prev, enabled: event.target.checked }))
                    }
                  />
                  {"\u542f\u7528\u4e0a\u4f20"}
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={manuscriptAttachment.required}
                    disabled={!manuscriptAttachment.enabled}
                    onChange={(event) =>
                      setManuscriptAttachment((prev) => ({ ...prev, required: event.target.checked }))
                    }
                  />
                  {"\u5fc5\u586b"}
                </label>
                <div className="space-y-2">
                  <Label htmlFor="manuscript-label">{"\u663e\u793a\u540d\u79f0"}</Label>
                  <Input
                    id="manuscript-label"
                    value={manuscriptAttachment.label}
                    disabled={!manuscriptAttachment.enabled}
                    onChange={(event) =>
                      setManuscriptAttachment((prev) => ({ ...prev, label: event.target.value }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manuscript-accept">{"\u5141\u8bb8\u683c\u5f0f"}</Label>
                  <Input
                    id="manuscript-accept"
                    placeholder=".doc,.docx,.pdf,.txt"
                    value={manuscriptAttachment.accept}
                    disabled={!manuscriptAttachment.enabled}
                    onChange={(event) =>
                      setManuscriptAttachment((prev) => ({ ...prev, accept: event.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="field-lines">{"\u8f93\u5165\u5b57\u6bb5\uff08\u6bcf\u884c\u4e00\u4e2a\uff09"}</Label>
                <Textarea
                  id="field-lines"
                  className="min-h-28"
                  value={fieldLines}
                  onChange={(event) => setFieldLines(event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject-template">{"\u90ae\u4ef6\u6807\u9898\u6a21\u677f"}</Label>
                <Textarea
                  id="subject-template"
                  className="min-h-20"
                  value={subjectTemplate}
                  onChange={(event) => setSubjectTemplate(event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="body-template">{"\u90ae\u4ef6\u6b63\u6587\u6a21\u677f"}</Label>
                <Textarea
                  id="body-template"
                  className="min-h-40"
                  value={bodyTemplate}
                  onChange={(event) => setBodyTemplate(event.target.value)}
                />
                <p className="text-xs text-slate-500">
                  {"\u4f7f\u7528\u5360\u4f4d\u7b26\uff0c\u4f8b\u5982\uff1a"}
                  {"{{??}}"}
                  {"\u3001"}
                  {"{{??}}"}
                  {"\u3001"}
                  {"{{??}}"}
                </p>
              </div>

              <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-medium">{"\u6536\u7a3f\u72b6\u6001"}</p>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={isChannelDeletedFlag}
                    onChange={(event) => setIsChannelDeletedFlag(event.target.checked)}
                  />
                  {"\u5df2\u505c\u6b62\u6536\u7a3f\uff08\u8f6f\u5220\u9664\uff0c\u524d\u53f0\u9690\u85cf\uff09"}
                </label>
                <p className="text-xs text-slate-500">
                  {"\u52fe\u9009\u540e\u8be5\u6e20\u9053\u4e0d\u5728\u9996\u9875\u6536\u7a3f\u5217\u8868\u663e\u793a\uff0c\u6570\u636e\u4ecd\u4fdd\u7559\u53ef\u6062\u590d"}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={handleSubmit} disabled={saving}>
                  {editingId ? <Pencil className="mr-2 size-4" /> : <Plus className="mr-2 size-4" />}
                  {saving ? "\u4fdd\u5b58\u4e2d..." : editingId ? "\u4fdd\u5b58\u4fee\u6539" : "\u65b0\u589e\u6e20\u9053"}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    {"\u53d6\u6d88\u7f16\u8f91"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">{"\u5df2\u6709\u6e20\u9053"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {channels.map((channel) => {
                const deleted = isChannelDeleted(channel);
                return (
                <button
                  key={channel.id}
                  type="button"
                  className={`w-full rounded-md border p-3 text-left transition-colors ${
                    deleted
                      ? "border-slate-200 bg-slate-100 opacity-75 hover:bg-slate-100"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                  onClick={() => handleEdit(channel)}
                >
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <span className={deleted ? "text-slate-500 line-through" : ""}>{channel.name}</span>
                    {deleted ? (
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-xs font-normal text-slate-600">
                        {"\u5df2\u505c\u6536"}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-slate-500">
                    {channel.recipientEmail || "\u672a\u914d\u7f6e\u6536\u7a3f\u90ae\u7bb1"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {channel.inputSchema?.length ?? 0} {"\u4e2a\u8f93\u5165\u5b57\u6bb5"} {"\u00b7"}{" "}
                    {channel.outputSchema?.length ?? 0} {"\u4e2a\u751f\u6210\u9879"}
                  </p>
                </button>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
