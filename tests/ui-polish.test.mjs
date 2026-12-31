import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('SafeMarkdown supports inline code, links, and pure-SVG Mermaid flowcharts', () => {
  const src = read('src/components/ui/SafeMarkdown.tsx');
  assert.match(src, /export function renderInline/);
  assert.match(src, /export function parseSimpleFlowchart/);
  assert.match(src, /export function SafeMarkdown/);
  assert.match(src, /lang === 'mermaid'/);
  assert.match(src, /showSource \? 'Diagram' : 'Source'/);
  assert.doesNotMatch(src, /dangerouslySetInnerHTML/);
});

test('ChatPanel and ConnectedApps reuse shared SafeMarkdown helpers', () => {
  const chat = read('src/components/dashboard/intelligence/ChatPanel.tsx');
  const connected = read('src/components/dashboard/ConnectedApps.tsx');
  assert.match(chat, /from '@\/components\/ui\/SafeMarkdown'/);
  assert.match(chat, /<SafeMarkdown content=\{m\.content\}/);
  assert.match(connected, /from '@\/components\/ui\/SafeMarkdown'/);
  assert.match(connected, /renderInline\(f\.title/);
  assert.match(connected, /renderInline\(f\.recommendation/);
});

test('TeamOrganizations prevents vertical button stretch and renders analytics stat cards', () => {
  const src = read('src/components/dashboard/TeamOrganizations.tsx');
  assert.match(src, /alignItems: 'flex-start'/);
  assert.match(src, /alignItems: 'center', flex: '1 1 320px'/);
  assert.match(src, /No analytics recorded yet/);
  assert.match(src, /Recent permission events/);
  assert.match(src, /Active seats/);
});
