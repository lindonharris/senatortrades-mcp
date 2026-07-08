#!/usr/bin/env node
// @firmhound/senatortrades-mcp: standalone MCP server for Senator Trades
// Transport: stdio (JSON-RPC 2.0)

import { createServer } from './server.js';

const server = createServer();

process.stdin.setEncoding('utf8');
let buffer = '';
// Track in-flight tool-call promises so we never exit mid-request: stdin can
// close (piped input, client disconnect) before an outstanding fetch() to the
// Firmhound API resolves, which would otherwise silently drop the response.
const pending = new Set<Promise<void>>();

function trackMessage(line: string): void {
  const promise = server.handleMessage(line);
  pending.add(promise);
  promise.finally(() => pending.delete(promise));
}

process.stdin.on('data', (chunk: string) => {
  buffer += chunk;
  const lines = buffer.split('\n');
  buffer = lines.pop() ?? '';
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed) {
      trackMessage(trimmed);
    }
  }
});

process.stdin.on('end', () => {
  if (buffer.trim()) {
    trackMessage(buffer.trim());
  }
  Promise.allSettled([...pending]).then(() => process.exit(0));
});

process.on('uncaughtException', (err) => {
  process.stderr.write(`Uncaught exception: ${err.message}\n`);
});

process.on('unhandledRejection', (reason) => {
  process.stderr.write(`Unhandled rejection: ${reason}\n`);
});
