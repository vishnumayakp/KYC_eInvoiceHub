import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import CredentialsDialog from '../../components/admin/CredentialsDialog';

const sourceModules = import.meta.glob<string>(
  ['../../**/*.ts', '../../**/*.tsx', '!../../test/**'],
  { query: '?raw', import: 'default', eager: true },
);

describe('Phase 12b: Frontend Security Hardening Checks', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('Static audit: zero dangerouslySetInnerHTML, innerHTML, or eval calls in src/', () => {
    const entries = Object.entries(sourceModules);
    expect(entries.length).toBeGreaterThan(20);

    const violations: string[] = [];
    for (const [file, content] of entries) {
      if (/\bdangerouslySetInnerHTML\b/.test(content)) violations.push(`dangerouslySetInnerHTML in ${file}`);
      if (/\.innerHTML\s*=/.test(content)) violations.push(`innerHTML in ${file}`);
      if (/\beval\s*\(/.test(content)) violations.push(`eval() in ${file}`);
    }

    expect(violations).toEqual([]);
  });

  it('CredentialsDialog never writes temporary passwords to localStorage or sessionStorage and clears on close', () => {
    const creds = {
      supplierCode: 'SEC-77',
      username: 'sec_user',
      email: 'sec@example.ae',
      temporaryPassword: 'Temp#Secret77',
      emailStatus: 'NotProvided',
      tempPasswordExpiresAt: '2026-12-10T00:00:00Z',
    };

    const { rerender } = render(<CredentialsDialog open credentials={creds} onClose={vi.fn()} />);
    expect(screen.getByDisplayValue('Temp#Secret77')).toBeInTheDocument();
    expect(JSON.stringify(localStorage)).not.toContain('Temp#Secret77');
    expect(JSON.stringify(sessionStorage)).not.toContain('Temp#Secret77');

    rerender(<CredentialsDialog open={false} credentials={null} onClose={vi.fn()} />);
    expect(screen.queryByDisplayValue('Temp#Secret77')).not.toBeInTheDocument();
  });

  it('axiosInstance response interceptor clears auth tokens from localStorage on 401', async () => {
    const axiosModule = await import('../../api/axiosInstance');
    const instance = axiosModule.default;

    localStorage.setItem('auth_token', 'stale-jwt');
    localStorage.setItem('auth_role', 'Supplier');

    const handlers = (instance.interceptors.response as unknown as {
      handlers: Array<{ rejected?: (err: unknown) => Promise<never> }>;
    }).handlers;
    const rejected = handlers.find((h) => typeof h.rejected === 'function')?.rejected;
    expect(rejected).toBeDefined();

    await expect(
      rejected!({
        config: { url: '/supplier/form' },
        response: { status: 401 },
      }),
    ).rejects.toBeDefined();

    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(localStorage.getItem('auth_role')).toBeNull();
  });
});
