import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import type { z } from 'zod';
import {
  ALLOWED_IPC_CHANNELS,
  AppError,
  errResult,
  okResult,
  type IpcChannel,
  type IpcResult,
} from '@linnmusic/shared';
import { isTrustedRendererUrl } from './url-guard';

export interface IpcValidationFailure {
  ok: false;
  reason: string;
}

export interface IpcValidationSuccess {
  ok: true;
}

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

export function registerValidatedIpcHandler<TSchema extends z.ZodTypeAny, TOutput>(
  channel: IpcChannel,
  schema: TSchema,
  handler: (input: z.infer<TSchema>, event: IpcMainInvokeEvent) => Promise<IpcResult<TOutput>>,
): void {
  if (!ALLOWED_IPC_CHANNELS.has(channel)) {
    throw new AppError(
      'INTERNAL_ERROR',
      `Attempted to register non-whitelisted IPC channel: ${channel}`,
    );
  }

  ipcMain.removeHandler(channel);
  ipcMain.handle(channel, async (event, rawPayload: unknown): Promise<IpcResult<TOutput>> => {
    const devServerUrl = process.env.VITE_DEV_SERVER_URL;
    const senderCheck = verifySenderFrameUrl(event.senderFrame?.url, devServerUrl);
    if (!senderCheck.ok) {
      return errResult('UNAUTHORIZED_IPC_SENDER', senderCheck.reason);
    }

    const parsed = schema.safeParse(rawPayload);
    if (!parsed.success) {
      return errResult('INVALID_INPUT', 'IPC payload failed schema validation.', {
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }

    try {
      return await handler(parsed.data, event);
    } catch (error) {
      if (error instanceof AppError) {
        return errResult(error.code, error.message, error.details);
      }
      const safeMessage =
        error instanceof Error ? error.message : 'Unexpected main-process IPC error.';
      return errResult('INTERNAL_ERROR', safeMessage);
    }
  });
}

export function wrapSuccess<T>(data: T): IpcResult<T> {
  return okResult(data);
}
