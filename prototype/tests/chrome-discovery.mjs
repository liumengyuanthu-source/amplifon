import { constants } from 'node:fs';
import { access } from 'node:fs/promises';
import path from 'node:path';

function candidatesFromPath() {
  const executableNames = process.platform === 'win32'
    ? ['chrome.exe', 'msedge.exe', 'chromium.exe']
    : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
  return (process.env.PATH || '')
    .split(path.delimiter)
    .filter(Boolean)
    .flatMap((directory) => executableNames.map((name) => path.join(directory, name)));
}

function runtimePlatformCandidates() {
  if (process.platform === 'darwin') {
    const volumeRoot = path.parse(process.execPath).root;
    const applicationRoots = [path.join(volumeRoot, 'Applications')];
    if (process.env.HOME) applicationRoots.push(path.join(process.env.HOME, 'Applications'));
    const appExecutables = [
      ['Google Chrome.app', 'Contents', 'MacOS', 'Google Chrome'],
      ['Chromium.app', 'Contents', 'MacOS', 'Chromium'],
    ];
    return applicationRoots.flatMap((directory) => appExecutables.map((segments) => path.join(directory, ...segments)));
  }

  if (process.platform === 'win32') {
    const applicationRoots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
    const appExecutables = [
      ['Google', 'Chrome', 'Application', 'chrome.exe'],
      ['Microsoft', 'Edge', 'Application', 'msedge.exe'],
    ];
    return applicationRoots.flatMap((directory) => appExecutables.map((segments) => path.join(directory, ...segments)));
  }

  return [];
}

export async function discoverChromeExecutable() {
  const candidates = [...new Set([
    process.env.CHROME_BIN,
    ...candidatesFromPath(),
    ...runtimePlatformCandidates(),
  ].filter(Boolean))];

  for (const candidate of candidates) {
    try {
      await access(candidate, constants.X_OK);
      return candidate;
    } catch {
      /* Try the next environment, PATH, or platform-discovered candidate. */
    }
  }

  throw new Error('Chrome/Chromium executable unavailable; set CHROME_BIN or add the browser executable to PATH.');
}
