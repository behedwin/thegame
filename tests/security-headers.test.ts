import { readFileSync } from 'node:fs';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';

const headers = readFileSync('public/_headers', 'utf8');
const header = (name: string) => headers.match(new RegExp(`^  ${name}: (.+)$`, 'm'))?.[1]?.trim();

/** CSP meta content of index.html as built in the given mode (nothing is written to disk). */
async function builtCsp(mode: string): Promise<string> {
  const result = await build({ mode, logLevel: 'silent', build: { write: false } });
  const outputs = (Array.isArray(result) ? result : [result]).flatMap((r) => ('output' in r ? r.output : []));
  const html = outputs.find((o) => o.fileName === 'index.html');
  if (html?.type !== 'asset') throw new Error('index.html missing from build');
  return String(html.source).match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1] ?? '';
}

describe('security headers', () => {
  it('web build ships a strict CSP that matches public/_headers', async () => {
    const csp = await builtCsp('production');
    expect(csp).toContain("script-src 'self';");
    expect(csp).not.toContain('unsafe');
    expect(header('Content-Security-Policy')).toBe(`${csp}; frame-ancestors 'none'`);
  }, 60_000);

  it('Android build keeps inline scripts for the Capacitor bridge but still blocks external sources', async () => {
    const csp = await builtCsp('android');
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).not.toMatch(/https?:|\*/);
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts['android:sync']).toContain('--mode android');
  }, 60_000);

  it('sets the headers GitHub Pages cannot send and drops the CORS wildcard', () => {
    expect(header('Strict-Transport-Security')).toMatch(/max-age=31536000/);
    expect(header('X-Frame-Options')).toBe('DENY');
    expect(header('X-Content-Type-Options')).toBe('nosniff');
    expect(header('Cross-Origin-Opener-Policy')).toBe('same-origin');
    expect(headers).toMatch(/^  ! Access-Control-Allow-Origin$/m);
    for (const line of headers.split('\n')) expect(line.length).toBeLessThanOrEqual(2000);
  });

  it('index.html sends no referrer', () => {
    expect(readFileSync('index.html', 'utf8')).toContain('<meta name="referrer" content="no-referrer" />');
  });
});
