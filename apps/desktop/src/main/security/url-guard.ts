export type UrlValidationResult = { valid: true; url: URL } | { valid: false; reason: string };

const MAX_EXTERNAL_URL_LENGTH = 2048;

/**
 * Validates external URLs before handing off to OS shell.
 * Only strict HTTPS URLs without embedded credentials are permitted in M0.
 */
export function validateExternalUrl(rawUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > MAX_EXTERNAL_URL_LENGTH) {
    return { valid: false, reason: 'URL is empty or exceeds maximum length.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Malformed URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      reason: `Unsupported URL protocol "${parsed.protocol}". Only https: is allowed.`,
    };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Credentials embedded in URL are prohibited.' };
  }

  if (!parsed.hostname) {
    return { valid: false, reason: 'URL hostname is missing.' };
  }

  return { valid: true, url: parsed };
}

/**
 * Checks whether a frame/navigation target belongs to the trusted desktop renderer origin.
 */
export function isTrustedRendererUrl(targetUrl: string, devServerUrl?: string): boolean {
  if (!targetUrl) {
    return false;
  }

  let parsedTarget: URL;
  try {
    parsedTarget = new URL(targetUrl);
  } catch {
    return false;
  }

  if (devServerUrl) {
    try {
      const parsedDev = new URL(devServerUrl);
      return parsedTarget.origin === parsedDev.origin;
    } catch {
      return false;
    }
  }

  return parsedTarget.protocol === 'file:';
}

export interface IpcValidationFailure {
  ok: false;
  reason: string;
}

export interface IpcValidationSuccess {
  ok: true;
}

/**
 * Verifies that an IPC sender frame URL belongs to the trusted renderer origin.
 * Kept Electron-free so it can be unit-tested without loading the Electron runtime.
 */
export function verifySenderFrameUrl(
  senderUrl: string | undefined,
  devServerUrl?: string,
): IpcValidationSuccess | IpcValidationFailure {
  if (!senderUrl) {
    return { ok: false, reason: 'Missing IPC sender frame URL.' };
  }
  if (!isTrustedRendererUrl(senderUrl, devServerUrl)) {
    return { ok: false, reason: `Untrusted IPC sender origin: ${senderUrl}` };
  }
  return { ok: true };
}
