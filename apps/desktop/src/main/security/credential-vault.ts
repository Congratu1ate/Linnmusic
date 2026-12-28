import { safeStorage } from 'electron';
import { AppError } from '@linnmusic/shared';

/**
 * OS-backed credential encryption utility (DPAPI on Windows, Keychain on macOS,
 * Secret Service on Linux). Kept strictly inside Electron Main and never bridged
 * to the Renderer process.
 */
export class CredentialVault {
  async isAvailable(): Promise<boolean> {
    try {
      return await safeStorage.isAsyncEncryptionAvailable();
    } catch {
      return false;
    }
  }

  async encryptSecret(plaintext: string): Promise<Buffer> {
    if (!(await this.isAvailable())) {
      throw new AppError(
        'CREDENTIAL_UNAVAILABLE',
        'OS secure credential storage is unavailable in the current environment.',
      );
    }
    return safeStorage.encryptString(plaintext);
  }

  async decryptSecret(encrypted: Buffer): Promise<string> {
    if (!(await this.isAvailable())) {
      throw new AppError(
        'CREDENTIAL_UNAVAILABLE',
        'OS secure credential storage is unavailable in the current environment.',
      );
    }
    return safeStorage.decryptString(encrypted);
  }
}

export const credentialVault = new CredentialVault();
