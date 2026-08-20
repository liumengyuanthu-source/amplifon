export function scanOutboundReferences(fileLabel, source) {
  const patterns = [
    /\b(?:href|src|action)\s*=\s*(["'])(?:(?:https?:)?\/\/|(?:tel|mailto):)[^"']+\1/gi,
    /\b(?:fetch|WebSocket|EventSource|sendBeacon|importScripts)\s*\(/g,
    /\bXMLHttpRequest\b/g,
    /@import\s+(?:url\(\s*)?["']?(?:https?:)?\/\//gi,
    /url\(\s*["']?(?:https?:)?\/\//gi,
  ];
  return patterns.flatMap((pattern) => Array.from(source.matchAll(pattern), (match) => `${fileLabel}: ${match[0]}`));
}
