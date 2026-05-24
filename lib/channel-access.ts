import type { ChannelDTO } from "@/lib/template";

export const FREE_CHANNEL_LIMIT = 5;

export const PAYWALL_PREVIEW_STORAGE_KEY = "tougao-paywall-preview-unlocked";
export const PAYWALL_EMAIL_STORAGE_KEY = "tougao-paywall-email";

export function splitChannels(channels: ChannelDTO[]) {
  const visibleChannels = channels.slice(0, FREE_CHANNEL_LIMIT);
  const lockedChannels = channels.slice(FREE_CHANNEL_LIMIT);
  const lockedCount = lockedChannels.length;
  return { visibleChannels, lockedChannels, lockedCount };
}

export function savePaywallPreviewUnlock(email: string) {
  window.localStorage.setItem(PAYWALL_PREVIEW_STORAGE_KEY, "true");
  window.localStorage.setItem(PAYWALL_EMAIL_STORAGE_KEY, email);
}

export function clearPaywallPreviewUnlock() {
  window.localStorage.removeItem(PAYWALL_PREVIEW_STORAGE_KEY);
  window.localStorage.removeItem(PAYWALL_EMAIL_STORAGE_KEY);
}

export function getSavedPaywallEmail() {
  return window.localStorage.getItem(PAYWALL_EMAIL_STORAGE_KEY)?.trim() ?? "";
}
