"use client";

import { useState } from "react";
import { Lock, Sparkles, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FREE_CHANNEL_LIMIT } from "@/lib/channel-access";

type ChannelPaywallDialogProps = {
  open: boolean;
  lockedCount: number;
  totalCount: number;
  onClose: () => void;
  onSubmitted: (email: string) => void;
};

export function ChannelPaywallDialog({
  open,
  lockedCount,
  totalCount,
  onClose,
  onSubmitted,
}: ChannelPaywallDialogProps) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  if (!open) {
    return null;
  }

  const handleSubmit = async () => {
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("请输入有效的邮箱地址");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/paywall-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          lockedCount,
          totalCount,
        }),
      });
      if (!response.ok) {
        throw new Error("submit failed");
      }
      setSubmitted(true);
      onSubmitted(trimmed);
    } catch {
      setError("提交失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/50"
        aria-label="关闭"
        onClick={onClose}
      />
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-amber-200 bg-white p-6 shadow-xl">
        <button
          type="button"
          className="absolute right-3 top-3 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          onClick={onClose}
          aria-label="关闭"
        >
          <X className="size-4" />
        </button>

        <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <Lock className="size-5" />
        </div>

        <h2 id="paywall-title" className="text-lg font-semibold text-slate-900">
          解锁全部收稿渠道
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          当前为体验版，仅开放前 {FREE_CHANNEL_LIMIT} 个渠道。另有{" "}
          <span className="font-medium text-amber-700">{lockedCount}</span>{" "}
          个渠道待解锁，留下邮箱后可预览渠道名称与模板（正式付费版将完整开放）。
        </p>

        <ul className="mt-4 space-y-2 text-sm text-slate-600">
          <li className="flex items-start gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-amber-500" />
            完整渠道模板与投稿格式一键生成
          </li>
          <li className="flex items-start gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-amber-500" />
            新渠道上线优先同步
          </li>
        </ul>

        {submitted ? (
          <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            已收到你的解锁意向。左侧列表已开放渠道预览，正式版上线后将通知你完成付费解锁。
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <div className="space-y-2">
              <Label htmlFor="paywall-email">留下邮箱，优先获得内测资格</Label>
              <Input
                id="paywall-email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    void handleSubmit();
                  }
                }}
              />
              {error ? <p className="text-xs text-red-600">{error}</p> : null}
            </div>
            <Button type="button" className="w-full" onClick={() => void handleSubmit()} disabled={submitting}>
              {submitting ? "提交中..." : "我想付费解锁"}
            </Button>
            <p className="text-center text-xs text-slate-500">MVP 验证中 · 暂不扣费，仅收集付费意愿</p>
          </div>
        )}
      </div>
    </div>
  );
}
