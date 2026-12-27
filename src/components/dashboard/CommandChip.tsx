'use client';

import { useState } from 'react';

export function CommandChip({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      className="app-cmd-chip"
      onClick={() => void handleCopy()}
      title={`Copy ${command}`}
    >
      <span>{command}</span>
      <span style={{ color: copied ? 'var(--green)' : 'var(--muted)', fontSize: 11 }}>
        {copied ? 'Copied' : 'Copy'}
      </span>
    </button>
  );
}
