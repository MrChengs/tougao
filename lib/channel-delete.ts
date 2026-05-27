export function normalizeDeletedAt(
  value: unknown,
  existing: string | null = null,
): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "boolean") {
    if (!value) {
      return null;
    }
    return existing ?? new Date().toISOString();
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed || trimmed === "false") {
      return null;
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      return existing ?? new Date().toISOString();
    }
    return parsed.toISOString();
  }
  return existing;
}

export function isChannelDeleted(channel: { deletedAt: string | null }) {
  return Boolean(channel.deletedAt);
}

export function filterActiveChannels<T extends { deletedAt: string | null }>(channels: T[]) {
  return channels.filter((channel) => !isChannelDeleted(channel));
}

export function resolveDeletedAtForSave(
  isDeleted: boolean,
  existing: string | null,
): string | null {
  if (!isDeleted) {
    return null;
  }
  return existing ?? new Date().toISOString();
}
