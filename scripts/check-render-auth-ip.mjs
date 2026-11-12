import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/lib/auth.ts', import.meta.url), 'utf8');
assert.match(source, /process\.env\.RENDER\s*===\s*["']true["']/, 'Render-specific trust boundary missing');
assert.match(source, /advanced\s*:\s*\{[\s\S]*?ipAddress\s*:\s*\{[\s\S]*?ipAddressHeaders\s*:\s*\[\s*["']cf-connecting-ip["']\s*\]/, 'Expected Cloudflare-injected client IP header');
assert.match(source, /rateLimit\s*:\s*\{[\s\S]*?enabled\s*:\s*true/, 'Rate limiting must stay enabled');
assert.match(source, /storage\s*:\s*["']database["']/, 'Rate limiting needs shared persistence');
assert.doesNotMatch(source, /disableIpTracking\s*:\s*true/, 'IP tracking must not be disabled');
console.log('PASS P5.50: Render-only trusted client IP header, persistent rate limiting preserved.');
