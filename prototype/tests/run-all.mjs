import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testsDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testsDirectory, '..');
const outputFile = path.join(root, 'artifacts', 'validation-output.txt');
const outputLabel = 'prototype/artifacts/validation-output.txt';
const validators = [
  'validate-publication-safety.mjs',
  'validate-outbound-scanner.mjs',
  'validate-figma-source.mjs',
  'validate-identity-states.mjs',
  'validate-inventory.mjs',
  'validate-mobile-contract.mjs',
  'validate-me-experience.mjs',
  'validate-gold-member-fidelity.mjs',
  'validate-click-chains.mjs',
  'validate-qr-integrity.mjs',
  'validate-shell-runtime.mjs',
  'validate-responsive.mjs',
  'validate-figma-responsive.mjs',
  'validate-figma-fidelity.mjs',
  'validate-commerce-runtime.mjs',
  'validate-referral-runtime.mjs',
  'validate-referral-appointment-runtime.mjs',
  'validate-referral-legacy-fidelity.mjs',
  'validate-mobile-0824-feedback.mjs',
  'validate-ui-reference-fidelity.mjs',
  'validate-dashboard-drilldown.mjs',
  'validate-dashboard-summary-runtime.mjs',
  'validate-pc-clickable-runtime.mjs',
  'validate-pc-operations-restructure.mjs',
  'validate-business-runtime.mjs',
  'validate-delivery-docs.mjs',
  'validate-final-cross-task.mjs',
];
const transcript = [];
let failed = false;

await mkdir(path.dirname(outputFile), { recursive: true });
await writeFile(outputFile, '');

function sanitizeTranscriptChunk(chunk) {
  return String(chunk).split(root).join('prototype');
}

for (const validator of validators) {
  const commandLabel = `node prototype/tests/${validator}`;
  const validatorPath = path.join('prototype', 'tests', validator);
  const header = `\n$ ${commandLabel}\n`;
  transcript.push(header);
  process.stdout.write(header);
  const exitCode = await new Promise((resolve) => {
    const child = spawn('node', [validatorPath], {
      cwd: path.dirname(root),
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    for (const [stream, destination] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
      stream.on('data', (chunk) => {
        transcript.push(sanitizeTranscriptChunk(chunk));
        destination.write(chunk);
      });
    }
    child.on('error', (error) => {
      const message = `${error.stack || error.message}\n`;
      transcript.push(sanitizeTranscriptChunk(message));
      process.stderr.write(message);
      resolve(1);
    });
    child.on('close', (code) => resolve(code ?? 1));
  });
  const footer = `[exit ${exitCode}] ${validator}\n`;
  transcript.push(footer);
  process.stdout.write(footer);
  if (exitCode !== 0) failed = true;
}

await writeFile(outputFile, transcript);
console.log(`Validation transcript refreshed: ${outputLabel}`);
if (failed) process.exitCode = 1;
