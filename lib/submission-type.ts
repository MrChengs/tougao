import {
  formatSubmissionDeadline,
  isSubmissionDeadlinePassed,
  normalizeSubmissionDeadline,
} from "@/lib/submission-deadline";

export type SubmissionTypeConfig = {
  /** 展示用标签，如「征稿类型」 */
  label: string;
  mode: "ongoing" | "deadline";
  /** 长期征稿时的展示文案 */
  ongoingText: string;
  /** YYYY-MM-DD，mode 为 deadline 时有效 */
  deadline: string | null;
};

export const DEFAULT_SUBMISSION_TYPE: SubmissionTypeConfig = {
  label: "征稿类型",
  mode: "ongoing",
  ongoingText: "长期征稿",
  deadline: null,
};

export function normalizeSubmissionType(
  value: unknown,
  legacyDeadline?: unknown,
): SubmissionTypeConfig {
  const legacy = normalizeSubmissionDeadline(legacyDeadline);

  if (value && typeof value === "object") {
    const config = value as Record<string, unknown>;
    const deadline = normalizeSubmissionDeadline(config.deadline ?? legacy);
    const mode =
      config.mode === "deadline" && deadline
        ? "deadline"
        : config.mode === "deadline" && !deadline
          ? "ongoing"
          : deadline
            ? "deadline"
            : "ongoing";

    return {
      label:
        typeof config.label === "string" && config.label.trim()
          ? config.label.trim()
          : DEFAULT_SUBMISSION_TYPE.label,
      mode,
      ongoingText:
        typeof config.ongoingText === "string" && config.ongoingText.trim()
          ? config.ongoingText.trim()
          : DEFAULT_SUBMISSION_TYPE.ongoingText,
      deadline: mode === "deadline" ? deadline : null,
    };
  }

  if (legacy) {
    return {
      ...DEFAULT_SUBMISSION_TYPE,
      mode: "deadline",
      deadline: legacy,
    };
  }

  return { ...DEFAULT_SUBMISSION_TYPE };
}

export function getSubmissionTypeDisplayValue(config: SubmissionTypeConfig) {
  if (config.mode === "ongoing" || !config.deadline) {
    return config.ongoingText;
  }
  return formatSubmissionDeadline(config.deadline);
}

export function isSubmissionTypePassed(config: SubmissionTypeConfig, now = new Date()) {
  if (config.mode !== "deadline" || !config.deadline) {
    return false;
  }
  return isSubmissionDeadlinePassed(config.deadline, now);
}

export function resolveSubmissionTypeForSave(
  label: string,
  isLongTerm: boolean,
  deadlineDate: string,
  ongoingText: string,
): SubmissionTypeConfig {
  const normalizedLabel = label.trim() || DEFAULT_SUBMISSION_TYPE.label;
  const normalizedOngoing = ongoingText.trim() || DEFAULT_SUBMISSION_TYPE.ongoingText;

  if (isLongTerm) {
    return {
      label: normalizedLabel,
      mode: "ongoing",
      ongoingText: normalizedOngoing,
      deadline: null,
    };
  }

  const deadline = normalizeSubmissionDeadline(deadlineDate);
  if (!deadline) {
    return {
      label: normalizedLabel,
      mode: "ongoing",
      ongoingText: normalizedOngoing,
      deadline: null,
    };
  }

  return {
    label: normalizedLabel,
    mode: "deadline",
    ongoingText: normalizedOngoing,
    deadline,
  };
}

/** 兼容旧 API / Prisma 字段 */
export function submissionTypeToLegacyDeadline(config: SubmissionTypeConfig) {
  return config.mode === "deadline" ? config.deadline : null;
}
