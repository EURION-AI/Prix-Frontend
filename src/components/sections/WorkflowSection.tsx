'use client';

import { WORKFLOW_MARKUP } from '@/data/markup/workflow';

/**
 * Interactive 4-step PR #284 walkthrough section (#workflow).
 * Synchronized with scroll, keyboard, and playback via controllers/main.js & experience.js.
 */
export function WorkflowSection() {
  return (
    <div
      style={{ display: 'contents' }}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: WORKFLOW_MARKUP }}
    />
  );
}
