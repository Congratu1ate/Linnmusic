import { z } from 'zod';

export const AppErrorCodeSchema = z.enum([
  'NOT_IMPLEMENTED',
  'INVALID_INPUT',
  'UNAUTHORIZED_IPC_SENDER',
  'UNSAFE_EXTERNAL_URL',
  'PLATFORM_UNVERIFIED',
  'PLATFORM_UNAVAILABLE',
  'PLAYBACK_UNAVAILABLE',
  'EXTERNAL_ONLY',
  'CREDENTIAL_UNAVAILABLE',
  'INTERNAL_ERROR',
  'NOT_FOUND',
]);

export type AppErrorCode = z.infer<typeof AppErrorCodeSchema>;

export const SerializedAppErrorSchema = z.object({
  code: AppErrorCodeSchema,
  message: z.string(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export type SerializedAppError = z.infer<typeof SerializedAppErrorSchema>;

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: AppErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }

  toJSON(): SerializedAppError {
    return {
      code: this.code,
      message: this.message,
      ...(this.details !== undefined ? { details: this.details } : {}),
    };
  }
}

export type IpcResult<T> = { ok: true; data: T } | { ok: false; error: SerializedAppError };

export function okResult<T>(data: T): IpcResult<T> {
  return { ok: true, data };
}

export function errResult(
  code: AppErrorCode,
  message: string,
  details?: Record<string, unknown>,
): IpcResult<never> {
  return {
    ok: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
}
