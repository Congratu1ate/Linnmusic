import { describe, expect, it } from 'vitest';
import {
  isTrustedRendererUrl,
  validateExternalUrl,
} from '../../apps/desktop/src/main/security/url-guard';
import { verifySenderFrameUrl } from '../../apps/desktop/src/main/security/ipc-guard';

describe('Main security guards', () => {
  it('accepts strict https external URLs', () => {
    const res = validateExternalUrl('https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC');
    expect(res.valid).toBe(true);
  });

  it('rejects insecure or dangerous URL protocols and embedded credentials', () => {
    expect(validateExternalUrl('http://example.com').valid).toBe(false);
    expect(validateExternalUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateExternalUrl('file:///C:/Windows/System32/cmd.exe').valid).toBe(false);
    expect(validateExternalUrl('https://user:pass@example.com').valid).toBe(false);
    expect(validateExternalUrl('').valid).toBe(false);
  });

  it('validates trusted renderer URLs in dev and prod modes', () => {
    expect(isTrustedRendererUrl('http://127.0.0.1:5173/#/search', 'http://127.0.0.1:5173')).toBe(
      true,
    );
    expect(isTrustedRendererUrl('https://evil.example.com', 'http://127.0.0.1:5173')).toBe(false);
    expect(isTrustedRendererUrl('file:///F:/projects/Linnmusic/dist/renderer/index.html')).toBe(
      true,
    );
    expect(isTrustedRendererUrl('https://evil.example.com')).toBe(false);
  });

  it('verifies IPC sender frame URLs strictly', () => {
    expect(verifySenderFrameUrl(undefined).ok).toBe(false);
    expect(verifySenderFrameUrl('https://untrusted.example.com').ok).toBe(false);
    expect(verifySenderFrameUrl('file:///app/dist/renderer/index.html').ok).toBe(true);
    expect(verifySenderFrameUrl('http://127.0.0.1:5173/', 'http://127.0.0.1:5173').ok).toBe(true);
  });
});
