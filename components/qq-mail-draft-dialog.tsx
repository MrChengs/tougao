"use client";

import { useEffect, useState } from "react";
import { ExternalLink, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getStoredQqMailCredentials,
  saveStoredQqMailCredentials,
  type StoredQqMailCredentials,
} from "@/lib/qq-mail-credentials";

type QqMailDraftDialogProps = {
  open: boolean;
  subject: string;
  recipient: string;
  bodyPreview: string;
  saving: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (credentials: StoredQqMailCredentials) => void;
};

export function QqMailDraftDialog({
  open,
  subject,
  recipient,
  bodyPreview,
  saving,
  error,
  onClose,
  onSubmit,
}: QqMailDraftDialogProps) {
  const [email, setEmail] = useState("");
  const [authCode, setAuthCode] = useState("");
  const [remember, setRemember] = useState(true);

  useEffect(() => {
    if (!open) {
      return;
    }
    const stored = getStoredQqMailCredentials();
    if (stored) {
      setEmail(stored.email);
      setAuthCode(stored.authCode);
    }
  }, [open]);

  if (!open) {
    return null;
  }

  const handleSubmit = () => {
    const credentials = { email: email.trim(), authCode: authCode.trim() };
    if (!credentials.email || !credentials.authCode) {
      return;
    }
    if (remember) {
      saveStoredQqMailCredentials(credentials);
    }
    onSubmit(credentials);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <button type="button" className="absolute inset-0 bg-slate-900/50" aria-label="关闭" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-xl border bg-white p-6 shadow-xl">
        <button
          type="button"
          className="absolute right-3 top-3 rounded-md p-1 text-slate-400 hover:bg-slate-100"
          onClick={onClose}
          aria-label="关闭"
        >
          <X className="size-4" />
        </button>

        <h2 className="text-lg font-semibold text-slate-900">保存到 QQ 邮箱草稿箱</h2>
        <p className="mt-2 text-sm text-slate-600">
          QQ 网页版无法从外部站点直接写入草稿。请使用 QQ 邮箱 IMAP 授权码，将内容保存到你的草稿箱。
        </p>

        <div className="mt-4 space-y-3">
          <div className="space-y-2">
            <Label htmlFor="qq-email">QQ 邮箱地址</Label>
            <Input
              id="qq-email"
              type="email"
              placeholder="yourname@qq.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="qq-auth-code">IMAP 授权码</Label>
            <Input
              id="qq-auth-code"
              type="password"
              placeholder="16 位授权码"
              value={authCode}
              onChange={(event) => setAuthCode(event.target.value)}
            />
            <a
              href="https://service.mail.qq.com/detail/0/75"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              如何获取授权码
              <ExternalLink className="size-3" />
            </a>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            在本机记住授权码（仅保存在浏览器）
          </label>
        </div>

        <div className="mt-4 rounded-md border bg-slate-50 p-3 text-xs text-slate-600">
          <p className="font-medium text-slate-800">即将保存的草稿</p>
          <p className="mt-1 truncate">收件人：{recipient || "未配置"}</p>
          <p className="mt-1 truncate">标题：{subject}</p>
          <p className="mt-1 line-clamp-3 whitespace-pre-wrap">正文：{bodyPreview}</p>
        </div>

        {error ? <p className="mt-3 text-xs text-red-600">{error}</p> : null}

        <div className="mt-5 flex gap-2">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            取消
          </Button>
          <Button type="button" className="flex-1" onClick={handleSubmit} disabled={saving}>
            {saving ? "保存中..." : "写入 QQ 草稿箱"}
          </Button>
        </div>
      </div>
    </div>
  );
}
