export type AboutLanguage = 'zh-CN' | 'en-US';

export type AboutVersionId = 'app' | 'electron' | 'chrome' | 'node';

export interface AboutVersionRow {
  readonly id: AboutVersionId;
  readonly label: string;
  readonly value: string;
}

export interface AboutInfo {
  readonly appName: string | null;
  readonly appVersion: string | null;
  readonly electronVersion: string | null;
  readonly chromeVersion: string | null;
  readonly nodeVersion: string | null;
}

const UNAVAILABLE_TEXT: Record<AboutLanguage, string> = {
  'zh-CN': '不可用',
  'en-US': 'Unavailable',
};

const VERSION_LABELS: Record<AboutLanguage, Record<AboutVersionId, string>> = {
  'zh-CN': { app: '应用版本', electron: 'Electron', chrome: 'Chrome', node: 'Node' },
  'en-US': { app: 'App Version', electron: 'Electron', chrome: 'Chrome', node: 'Node' },
};

function normalizeText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Normalizes a version string for display: trims whitespace and treats empty
 * values, non-strings and the "unknown" placeholder as unavailable (null).
 */
export function normalizeVersion(value: unknown): string | null {
  const text = normalizeText(value);
  if (text === null) return null;
  return text.toLowerCase() === 'unknown' ? null : text;
}

/**
 * Normalizes the IPC SystemInfo payload for the About section. Returns null
 * when the payload is not an object so callers render an unavailable state
 * instead of inventing version values.
 */
export function normalizeAboutInfo(value: unknown): AboutInfo | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  return {
    appName: normalizeText(record.appName),
    appVersion: normalizeVersion(record.appVersion),
    electronVersion: normalizeVersion(record.electronVersion),
    chromeVersion: normalizeVersion(record.chromeVersion),
    nodeVersion: normalizeVersion(record.nodeVersion),
  };
}

/**
 * Formats localized About version rows. Missing/unavailable fields are shown
 * as "不可用"/"Unavailable" and are never replaced with fabricated values.
 */
export function formatAboutVersionRows(
  value: unknown,
  language: AboutLanguage = 'zh-CN',
): AboutVersionRow[] {
  const info = normalizeAboutInfo(value);
  const unavailable = UNAVAILABLE_TEXT[language];
  const labels = VERSION_LABELS[language];
  return [
    { id: 'app', label: labels.app, value: info?.appVersion ?? unavailable },
    { id: 'electron', label: labels.electron, value: info?.electronVersion ?? unavailable },
    { id: 'chrome', label: labels.chrome, value: info?.chromeVersion ?? unavailable },
    { id: 'node', label: labels.node, value: info?.nodeVersion ?? unavailable },
  ];
}
