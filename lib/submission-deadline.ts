const DEADLINE_FIELD_PATTERN = /截止日期|投稿截止|截止日|deadline|due_date/i;

export function isDeadlineInputField(key: string, label: string) {
  const normalizedKey = key.trim().toLowerCase();
  return (
    DEADLINE_FIELD_PATTERN.test(key) ||
    DEADLINE_FIELD_PATTERN.test(label) ||
    normalizedKey === "submission_deadline" ||
    normalizedKey === "submissiondeadline"
  );
}

/** 空字符串表示长期征稿，无截止日期 */
export function normalizeSubmissionDeadline(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return null;
  }
  const [year, month, day] = trimmed.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return trimmed;
}

export function formatSubmissionDeadline(date: string) {
  const [year, month, day] = date.split("-");
  return `${year}年${Number(month)}月${Number(day)}日`;
}

export function isSubmissionDeadlinePassed(deadline: string | null, now = new Date()) {
  const normalized = normalizeSubmissionDeadline(deadline);
  if (!normalized) {
    return false;
  }
  const [year, month, day] = normalized.split("-").map(Number);
  const endOfDeadlineDay = new Date(year, month - 1, day, 23, 59, 59, 999);
  return now.getTime() > endOfDeadlineDay.getTime();
}

export function getSubmissionDeadlineDraftWarning(channelName: string, deadline: string) {
  return `「${channelName}」已过征稿截止日期（${formatSubmissionDeadline(deadline)}），请确认是否仍要生成 QQ 邮箱草稿。`;
}
