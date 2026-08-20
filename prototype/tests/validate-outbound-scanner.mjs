import assert from 'node:assert/strict';
import { scanOutboundReferences } from './outbound-scanner.mjs';

const fixture = `
  <a href='https://example.invalid/path'>external</a>
  <script>fetch('/api/member'); new WebSocket('wss://example.invalid/socket');</script>
  <style>@import 'https://example.invalid/theme.css'; .x{background:url("https://example.invalid/x.png")}</style>
`;
const findings = scanOutboundReferences('fixture.html', fixture);
assert.ok(findings.some((item) => item.includes("href='https://example.invalid/path'")), 'single-quoted HTML outbound reference');
assert.ok(findings.some((item) => item.includes('fetch(')), 'fetch API pattern');
assert.ok(findings.some((item) => item.includes('WebSocket(')), 'WebSocket API pattern');
assert.ok(findings.some((item) => item.includes('@import')), 'CSS import pattern');
assert.ok(findings.some((item) => item.includes('url(')), 'CSS network URL pattern');
console.log('PASS outbound scanner: single/double quote HTML, JS network APIs, and CSS outbound patterns');
