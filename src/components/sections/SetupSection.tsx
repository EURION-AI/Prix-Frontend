'use client';

import { SETUP_MARKUP } from '@/data/markup/setup';

/**
 * Interactive workflow builder IDE (#setup) with glowing portal beam, Git DAG commit tree,
 * Split/Unified PR #284 diff, MCP JSON-RPC panel, PR Checks, and scripted terminal.
 * Powered by controllers/main.js, studio.js & workbench.js.
 */
export function SetupSection() {
  return (
    <div
      style={{ display: 'contents' }}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: SETUP_MARKUP }}
    />
  );
}
