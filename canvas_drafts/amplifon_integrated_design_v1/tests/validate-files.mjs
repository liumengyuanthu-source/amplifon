import { access, readFile, readdir, stat } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const manifestPath = path.join(canvasDirectory, 'references', 'source-manifest.js');
const manifestUrl = pathToFileURL(manifestPath).href;
const transientPathFragments = [
  path.join('/', 'var', 'folders') + path.sep,
  path.join('/', 'private', 'tmp') + path.sep,
];

const failures = [];
const expect = (condition, message) => {
  if (!condition) failures.push(message);
};

async function exists(filePath) {
  try {
    await access(filePath, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? collectFiles(fullPath) : [fullPath];
  }));
  return files.flat();
}

let sourceManifest;
try {
  ({ sourceManifest } = await import(manifestUrl));
} catch (error) {
  failures.push(`unable to load source manifest: ${error.message}`);
}

if (sourceManifest) {
  expect(Array.isArray(sourceManifest), 'source manifest must be an array');
  expect(sourceManifest.length === 31, `expected 31 sources, received ${sourceManifest.length}`);

  const kimiSources = sourceManifest.filter((source) => source.type === 'kimi-page');
  const inspirationSources = sourceManifest.filter((source) => source.type === 'inspiration');
  expect(kimiSources.length === 18, `expected 18 Kimi pages, received ${kimiSources.length}`);
  expect(inspirationSources.length === 4, `expected 4 inspiration assets, received ${inspirationSources.length}`);

  for (const source of sourceManifest) {
    for (const field of ['sourceId', 'title', 'type', 'originalPath', 'localPath', 'decision', 'borrow', 'reject', 'phase']) {
      expect(Boolean(source[field]), `${source.sourceId ?? 'unknown'} is missing ${field}`);
    }
    expect(!transientPathFragments.some((fragment) => source.localPath.includes(fragment)), `${source.sourceId} localPath points to a temporary directory`);
    expect(await exists(path.resolve(path.dirname(manifestPath), source.localPath)), `${source.sourceId} localPath is missing: ${source.localPath}`);
  }

  for (const source of kimiSources) {
    const pagePath = path.resolve(path.dirname(manifestPath), source.localPath);
    const html = await readFile(pagePath, 'utf8').catch((error) => {
      failures.push(`${source.sourceId} cannot be independently read: ${error.message}`);
      return '';
    });
    expect(/<!doctype html|<html[\s>]/i.test(html), `${source.sourceId} is not an HTML document`);
  }

  for (const source of inspirationSources) {
    const imagePath = path.resolve(path.dirname(manifestPath), source.localPath);
    const imageInfo = await stat(imagePath).catch((error) => {
      failures.push(`${source.sourceId} cannot be inspected: ${error.message}`);
      return null;
    });
    expect(imageInfo?.size > 0, `${source.sourceId} JPG is empty`);
  }
}

for (const filePath of await collectFiles(canvasDirectory)) {
  const content = await readFile(filePath, 'utf8').catch(() => '');
  expect(!transientPathFragments.some((fragment) => content.includes(fragment)), `temporary-path reference found in ${path.relative(canvasDirectory, filePath)}`);
}

if (failures.length) {
  console.error(`FAIL validation (${failures.length} issue${failures.length === 1 ? '' : 's'}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`PASS sources: ${sourceManifest.length}, Kimi pages: ${sourceManifest.filter((source) => source.type === 'kimi-page').length}, inspiration assets: ${sourceManifest.filter((source) => source.type === 'inspiration').length}`);
}
