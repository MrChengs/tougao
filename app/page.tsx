"use client";

import { useEffect, useMemo, useState } from "react";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { FileDown, ListTodo, Lock, Mail, PenSquare, Send } from "lucide-react";

import { CopyableField } from "@/components/copyable-field";

import { ChannelSubmissionTypeField } from "@/components/channel-submission-type-field";
import { ManuscriptUpload } from "@/components/manuscript-upload";
import { ChannelPaywallDialog } from "@/components/channel-paywall-dialog";
import {
  clearPaywallPreviewUnlock,
  getSavedPaywallEmail,
  savePaywallPreviewUnlock,
  splitChannels,
} from "@/lib/channel-access";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_MANUSCRIPT_ATTACHMENT,
  type ManuscriptFile,
} from "@/lib/manuscript-attachment";
import type { ChannelDTO } from "@/lib/template";
import { QqMailDraftDialog } from "@/components/qq-mail-draft-dialog";
import {
  getStoredQqMailCredentials,
  type StoredQqMailCredentials,
} from "@/lib/qq-mail-credentials";
import { openQqMailDraftsPage } from "@/lib/qq-mail-draft";
import { getSubmissionDeadlineDraftWarning } from "@/lib/submission-deadline";
import { isSubmissionTypePassed } from "@/lib/submission-type";
import {
  buildTemplateValues,
  filterUserInputSchema,
  isValidEmail,
  renderOutputSchema,
} from "@/lib/template";

export default function Home() {
  const [channels, setChannels] = useState<ChannelDTO[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState("");
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [draftHint, setDraftHint] = useState("");
  const [qqDraftDialogOpen, setQqDraftDialogOpen] = useState(false);
  const [qqDraftSaving, setQqDraftSaving] = useState(false);
  const [qqDraftError, setQqDraftError] = useState("");
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [previewUnlocked, setPreviewUnlocked] = useState(false);
  const [manuscript, setManuscript] = useState<ManuscriptFile | null>(null);
  const [manuscriptError, setManuscriptError] = useState("");

  const { visibleChannels, lockedChannels, lockedCount } = useMemo(
    () => splitChannels(channels),
    [channels],
  );

  useEffect(() => {
    const savedEmail = getSavedPaywallEmail();
    if (!savedEmail) {
      clearPaywallPreviewUnlock();
      setPreviewUnlocked(false);
      return;
    }

    fetch(`/api/paywall-interest?email=${encodeURIComponent(savedEmail)}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { previewUnlocked?: boolean }) => {
        if (data.previewUnlocked) {
          savePaywallPreviewUnlock(savedEmail);
          setPreviewUnlocked(true);
          return;
        }
        clearPaywallPreviewUnlock();
        setPreviewUnlocked(false);
      })
      .catch(() => {
        clearPaywallPreviewUnlock();
        setPreviewUnlocked(false);
      });
  }, []);

  useEffect(() => {
    if (previewUnlocked) {
      return;
    }
    const isLockedSelection = lockedChannels.some((channel) => channel.id === selectedChannelId);
    const firstVisible = visibleChannels[0];
    if (!isLockedSelection || !firstVisible) {
      return;
    }

    setSelectedChannelId(firstVisible.id);
    setFormValues(() => {
      const nextValues: Record<string, string> = {};
      for (const field of filterUserInputSchema(firstVisible.inputSchema)) {
        nextValues[field.key] = "";
      }
      return nextValues;
    });
  }, [previewUnlocked, lockedChannels, selectedChannelId, visibleChannels]);

  const handlePaywallSubmitted = (email: string) => {
    savePaywallPreviewUnlock(email);
    setPreviewUnlocked(true);
  };

  const selectChannel = (channelId: string, availableChannels: ChannelDTO[] = channels) => {
    setSelectedChannelId(channelId);
    setManuscript(null);
    setManuscriptError("");
    const channel = availableChannels.find((item) => item.id === channelId);
    if (!channel) {
      setFormValues({});
      return;
    }

    setFormValues((prev) => {
      const nextValues: Record<string, string> = {};
      for (const field of filterUserInputSchema(channel.inputSchema)) {
        nextValues[field.key] = prev[field.key] ?? "";
      }
      return nextValues;
    });
  };

  const selectedChannel = useMemo(
    () => channels.find((channel) => channel.id === selectedChannelId),
    [channels, selectedChannelId],
  );

  const userInputSchema = useMemo(
    () => filterUserInputSchema(selectedChannel?.inputSchema ?? []),
    [selectedChannel?.inputSchema],
  );

  const manuscriptConfig = selectedChannel?.manuscriptAttachment ?? DEFAULT_MANUSCRIPT_ATTACHMENT;

  const ensureManuscript = () => {
    if (!manuscriptConfig.enabled || !manuscriptConfig.required) {
      return null;
    }
    if (!manuscript) {
      return `???${manuscriptConfig.label}`;
    }
    return null;
  };

  const downloadUploadedManuscript = () => {
    if (!manuscript) {
      return;
    }
    const binary = atob(manuscript.contentBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: manuscript.mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = manuscript.fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    fetch("/api/channels", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: ChannelDTO[]) => {
        setChannels(data);
        if (data[0]) {
          setSelectedChannelId(data[0].id);
          const initialValues: Record<string, string> = {};
          for (const field of filterUserInputSchema(data[0].inputSchema)) {
            initialValues[field.key] = "";
          }
          setFormValues(initialValues);
        }
      });
  }, []);

  const templateValues = useMemo(
    () => buildTemplateValues(selectedChannel, formValues),
    [selectedChannel, formValues],
  );

  const outputResults = useMemo(
    () => renderOutputSchema(selectedChannel?.outputSchema ?? [], templateValues),
    [selectedChannel?.outputSchema, templateValues],
  );

  const bodyText = useMemo(() => {
    if (outputResults.body) {
      return outputResults.body;
    }
    const bodyField = selectedChannel?.outputSchema.find((field) => field.key === "body");
    if (bodyField) {
      return outputResults[bodyField.key] ?? "";
    }
    return Object.values(outputResults).at(-1) ?? "";
  }, [outputResults, selectedChannel?.outputSchema]);

  const emailSubject = useMemo(() => outputResults.subject ?? "", [outputResults]);

  const saveSubmissionRecord = async () => {
    if (!selectedChannel) {
      return;
    }
    try {
      await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channelId: selectedChannel.id,
          inputData: {
            ...formValues,
            ...(manuscript
              ? {
                  __attachment: {
                    fileName: manuscript.fileName,
                    size: manuscript.size,
                    mimeType: manuscript.mimeType,
                  },
                }
              : {}),
          },
          outputSubject: emailSubject,
          outputBody: bodyText,
        }),
      });
    } catch (error) {
      console.error("\u4FDD\u5B58\u6295\u7A3F\u8BB0\u5F55\u5931\u8D25", error);
    }
  };

  const copyText = async (value: string, target: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedTarget(target);
    setTimeout(() => setCopiedTarget(null), 1200);
  };

  const exportWord = async () => {
    if (!selectedChannel) {
      return;
    }

    const manuscriptValidation = ensureManuscript();
    if (manuscriptValidation) {
      setManuscriptError(manuscriptValidation);
      return;
    }

    const paragraphs = bodyText.split("\n").map((line) => {
      const separatorIndex = line.indexOf("\uFF1A");
      if (separatorIndex > 0) {
        const label = line.slice(0, separatorIndex + 1);
        const content = line.slice(separatorIndex + 1).trimStart();
        return new Paragraph({
          spacing: { after: 180 },
          children: [
            new TextRun({ text: label, bold: true }),
            new TextRun({ text: content }),
          ],
        });
      }

      if (!line.trim()) {
        return new Paragraph({
          spacing: { after: 180 },
          children: [new TextRun({ text: "" })],
        });
      }

      return new Paragraph({
        spacing: { after: 180 },
        children: [new TextRun({ text: line })],
      });
    });

    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              spacing: { after: 240 },
              children: [new TextRun({ text: "\u6295\u7A3F\u90AE\u4EF6\u6B63\u6587", bold: true, size: 30 })],
            }),
            ...paragraphs,
          ],
        },
      ],
    });

    await saveSubmissionRecord();

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "\u6295\u7A3F\u6587\u6863.docx";
    link.click();
    URL.revokeObjectURL(url);
  };

  const submitQqMailDraft = async (credentials: StoredQqMailCredentials) => {
    if (!selectedChannel) {
      return;
    }

    const subject = emailSubject.trim() || "\u6295\u7A3F\u90AE\u4EF6";
    const body = bodyText.trim();
    const to = selectedChannel.recipientEmail?.trim() ?? "";
    if (!to || !isValidEmail(to)) {
      setDraftHint("\u5f53\u524d\u6e20\u9053\u672a\u914d\u7f6e\u6536\u7a3f\u90ae\u7bb1\uff0c\u8bf7\u5728\u6e20\u9053\u7ba1\u7406\u4e2d\u8865\u5148");
      setTimeout(() => setDraftHint(""), 5000);
      return;
    }

    const manuscriptValidation = ensureManuscript();
    if (manuscriptValidation) {
      setManuscriptError(manuscriptValidation);
      return;
    }

    if (!confirmPastDeadlineDraft()) {
      return;
    }

    setQqDraftSaving(true);
    setQqDraftError("");

    try {
      const response = await fetch("/api/qq-mail-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: credentials.email,
          authCode: credentials.authCode,
          subject,
          body,
          to,
          attachment: manuscript
            ? {
                fileName: manuscript.fileName,
                mimeType: manuscript.mimeType,
                contentBase64: manuscript.contentBase64,
              }
            : undefined,
        }),
      });
      const data = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(data.message ?? "\u4FDD\u5B58\u8349\u7A3F\u5931\u8D25");
      }

      await saveSubmissionRecord();
      setQqDraftDialogOpen(false);
      openQqMailDraftsPage();
      setDraftHint(
        "\u5DF2\u5199\u5165 QQ \u90AE\u7BB1\u8349\u7A3F\u7BB1\uFF0C\u8BF7\u5728\u7F51\u9875\u7248\u300C\u8349\u7A3F\u7BB1\u300D\u4E2D\u67E5\u770B\u5E76\u53D1\u9001\u3002",
      );
      setTimeout(() => setDraftHint(""), 8000);
    } catch (error) {
      setQqDraftError(error instanceof Error ? error.message : "\u4FDD\u5B58\u8349\u7A3F\u5931\u8D25");
    } finally {
      setQqDraftSaving(false);
    }
  };

  const createQqMailDraft = async () => {
    if (!selectedChannel) {
      return;
    }

    if (!bodyText.trim()) {
      setDraftHint("\u8BF7\u5148\u586B\u5199\u8F93\u5165\u5185\u5BB9\uFF0C\u518D\u751F\u6210\u90AE\u7BB1\u8349\u7A3F");
      setTimeout(() => setDraftHint(""), 4000);
      return;
    }

    const manuscriptValidation = ensureManuscript();
    if (manuscriptValidation) {
      setManuscriptError(manuscriptValidation);
      return;
    }

    const to = selectedChannel.recipientEmail?.trim() ?? "";
    if (!to || !isValidEmail(to)) {
      setDraftHint("\u5f53\u524d\u6e20\u9053\u672a\u914d\u7f6e\u6536\u7a3f\u90ae\u7bb1\uff0c\u8bf7\u5728\u6e20\u9053\u7ba1\u7406\u4e2d\u8865\u5148");
      setTimeout(() => setDraftHint(""), 5000);
      return;
    }

    if (!confirmPastDeadlineDraft()) {
      return;
    }

    setQqDraftError("");
    const stored = getStoredQqMailCredentials();
    if (stored) {
      await submitQqMailDraft(stored);
      return;
    }

    setQqDraftDialogOpen(true);
  };

  const updateValue = (key: string, value: string) => {
    setFormValues((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const confirmPastDeadlineDraft = () => {
    const submissionType = selectedChannel?.submissionType;
    if (!submissionType?.deadline || !isSubmissionTypePassed(submissionType)) {
      return true;
    }
    return window.confirm(
      getSubmissionDeadlineDraftWarning(selectedChannel.name, submissionType.deadline),
    );
  };

  return (
    <>
      <main className="grid min-h-dvh grid-rows-[minmax(0,min(1fr,10vh))_auto_minmax(0,min(1fr,10vh))] bg-muted px-[clamp(1rem,4vw,3rem)]">
        <div aria-hidden className="min-h-0" />
        <div className="mx-auto w-full max-w-[100rem] min-h-0">
          <div className="grid grid-cols-1 gap-[clamp(0.75rem,2vw,1rem)] md:grid-cols-2 lg:grid-cols-[minmax(12rem,15rem)_minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(14rem,16.25rem)_minmax(0,1fr)_minmax(0,1fr)]">
            <Card className="bg-card shadow-sm md:col-span-2 lg:col-span-1">
          <CardHeader className="pb-2 lg:pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ListTodo className="size-4 text-primary" />
              {"\u6536\u7A3F\u6E20\u9053"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap gap-2 lg:flex-col lg:gap-2">
            {visibleChannels.map((channel) => (
              <button
                key={channel.id}
                type="button"
                onClick={() => selectChannel(channel.id)}
                className={`rounded-md border px-3 py-2 text-left text-sm transition-colors lg:w-full ${
                  selectedChannelId === channel.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-muted"
                }`}
              >
                {channel.name}
              </button>
            ))}
            {lockedCount > 0 && !previewUnlocked ? (
              <button
                type="button"
                onClick={() => setPaywallOpen(true)}
                className="w-full min-w-[12rem] flex-1 rounded-md border border-dashed border-amber-300 bg-amber-50 px-3 py-2.5 text-left text-sm text-amber-900 transition-colors hover:bg-amber-100 lg:min-w-0 lg:flex-none"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Lock className="size-4 shrink-0" />
                  {"\u8FD8\u6709 "}
                  {lockedCount}
                  {" \u4E2A\u6E20\u9053\u5F85\u89E3\u9501"}
                </span>
                <span className="mt-1 block text-xs text-amber-700/80">
                  {"\u4ED8\u8D39\u89E3\u9501\u540E\u53EF\u67E5\u770B\u5E76\u4F7F\u7528\u5168\u90E8\u6E20\u9053"}
                </span>
              </button>
            ) : null}
            {previewUnlocked && lockedChannels.length > 0 ? (
              <>
                <p className="w-full basis-full px-1 pt-1 text-xs font-medium text-muted-foreground">
                  {"\u5DF2\u767B\u8BB0 \u00B7 \u6E20\u9053\u9884\u89C8"}
                </p>
                {lockedChannels.map((channel) => (
                  <button
                    key={channel.id}
                    type="button"
                    onClick={() => selectChannel(channel.id)}
                    className={`rounded-md border px-3 py-2 text-left text-sm transition-colors lg:w-full ${
                      selectedChannelId === channel.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card hover:bg-muted"
                    }`}
                  >
                    {channel.name}
                  </button>
                ))}
              </>
            ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-sm md:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PenSquare className="size-4 text-primary" />
              {"\u8F93\u5165\u5185\u5BB9"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedChannel ? (
              <ChannelSubmissionTypeField config={selectedChannel.submissionType} />
            ) : null}
            {userInputSchema.map((field) => (
              <div className="space-y-2" key={field.key}>
                <Label htmlFor={field.key}>{field.label}</Label>
                {field.type === "textarea" ? (
                  <Textarea
                    id={field.key}
                    placeholder={field.placeholder ?? `\u8BF7\u8F93\u5165${field.label}`}
                    className="min-h-24 sm:min-h-28 lg:min-h-32"
                    value={formValues[field.key] ?? ""}
                    onChange={(event) => updateValue(field.key, event.target.value)}
                  />
                ) : (
                  <Input
                    id={field.key}
                    type={field.type ?? "text"}
                    placeholder={field.placeholder ?? `\u8BF7\u8F93\u5165${field.label}`}
                    value={formValues[field.key] ?? ""}
                    onChange={(event) => updateValue(field.key, event.target.value)}
                  />
                )}
              </div>
            ))}
            <ManuscriptUpload
              config={manuscriptConfig}
              value={manuscript}
              error={manuscriptError}
              onChange={setManuscript}
              onError={setManuscriptError}
            />
          </CardContent>
        </Card>

        <Card className="bg-card shadow-sm md:col-span-1 lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="size-4 text-primary" />
              {"\u751F\u6210\u7ED3\u679C"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedChannel?.recipientEmail ? (
              <div className="space-y-2">
                <Label>{"\u6536\u4ef6\u4eba"}</Label>
                <Input value={selectedChannel.recipientEmail} readOnly className="bg-muted/50" />
              </div>
            ) : null}
            {(selectedChannel?.outputSchema ?? []).map((field) => {
              const value = outputResults[field.key] ?? "";
              const isMultiline = field.template.includes("\n") || field.key === "body";

              return (
                <CopyableField
                  key={field.key}
                  id={`output-${field.key}`}
                  label={field.label}
                  value={value}
                  multiline={isMultiline}
                  copied={copiedTarget === field.key}
                  onCopy={() => void copyText(value, field.key)}
                />
              );
            })}

            <div className="space-y-2">
              <Button type="button" className="w-full" variant="outline" onClick={() => void exportWord()}>
                <FileDown className="mr-2 size-4" />
                {"\u5BFC\u51FA\u90AE\u4EF6\u6B63\u6587\u4E3A Word"}
              </Button>
              {manuscript ? (
                <Button type="button" className="w-full" variant="outline" onClick={downloadUploadedManuscript}>
                  <FileDown className="mr-2 size-4" />
                  {"\u4E0B\u8F7D\u5C0F\u8BF4\u9644\u4EF6"}
                </Button>
              ) : null}
              {manuscriptConfig.enabled ? (
                <p className="text-xs text-muted-foreground">
                  {"\u300C\u5BFC\u51FA\u90AE\u4EF6\u6B63\u6587\u4E3A Word\u300D\u4EC5\u5305\u542B\u751F\u6210\u7684\u90AE\u4EF6\u5185\u5BB9\uFF1B\u6536\u7A3F\u8981\u6C42\u7684\u5C0F\u8BF4\u6587\u4EF6\u8BF7\u5728\u5DE6\u4FA7\u4E0A\u4F20\u3002"}
                </p>
              ) : null}
              <Button type="button" className="w-full" onClick={() => void createQqMailDraft()}>
                <Send className="mr-2 size-4" />
                {"\u751F\u6210 QQ \u90AE\u7BB1\u8349\u7A3F"}
              </Button>
              {draftHint ? (
                <p className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-xs leading-relaxed text-primary">
                  {draftHint}
                </p>
              ) : null}
            </div>
          </CardContent>
            </Card>
          </div>
        </div>
        <div aria-hidden className="min-h-0" />
      </main>

      <ChannelPaywallDialog
        open={paywallOpen}
        lockedCount={lockedCount}
        totalCount={channels.length}
        onClose={() => setPaywallOpen(false)}
        onSubmitted={handlePaywallSubmitted}
      />

      <QqMailDraftDialog
        open={qqDraftDialogOpen}
        subject={emailSubject.trim() || "\u6295\u7A3F\u90AE\u4EF6"}
        recipient={selectedChannel?.recipientEmail ?? ""}
        bodyPreview={bodyText}
        saving={qqDraftSaving}
        error={qqDraftError}
        onClose={() => {
          if (!qqDraftSaving) {
            setQqDraftDialogOpen(false);
            setQqDraftError("");
          }
        }}
        onSubmit={(credentials) => void submitQqMailDraft(credentials)}
      />
    </>
  );
}
