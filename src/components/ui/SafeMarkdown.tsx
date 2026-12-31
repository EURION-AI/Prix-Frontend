'use client';

import { useState, type ReactNode } from 'react';

export function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let idx = 0;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**') && tok.endsWith('**')) {
      nodes.push(<strong key={`${keyPrefix}-b-${idx++}`}>{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith('`') && tok.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          style={{
            padding: '1px 5px',
            borderRadius: 4,
            background: 'rgba(120,120,140,0.14)',
            fontFamily: 'var(--mono)',
            fontSize: '0.92em',
          }}
        >
          {tok.slice(1, -1)}
        </code>,
      );
    } else if (tok.startsWith('[')) {
      const lm = tok.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (lm) {
        nodes.push(
          <a key={`${keyPrefix}-a-${idx++}`} href={lm[2]} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>
            {lm[1]}
          </a>,
        );
      } else {
        nodes.push(tok);
      }
    }
    last = m.index + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

interface ParsedNode {
  id: string;
  label: string;
}

interface ParsedEdge {
  from: string;
  to: string;
  label?: string;
}

interface ParsedFlowchart {
  direction: 'LR' | 'TD';
  nodes: ParsedNode[];
  edges: ParsedEdge[];
}

export function parseSimpleFlowchart(source: string): ParsedFlowchart | null {
  const lines = source
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('%%'));
  if (lines.length < 2) return null;
  const header = lines[0].match(/^(?:flowchart|graph)\s+(LR|RL|TD|TB)$/i);
  if (!header) return null;
  const direction: 'LR' | 'TD' = /^LR|RL$/i.test(header[1]) ? 'LR' : 'TD';

  const nodeMap = new Map<string, ParsedNode>();
  const ensureNode = (rawId: string, rawLabel?: string) => {
    const id = rawId.trim();
    if (!id) return;
    const cleaned = rawLabel?.replace(/^["']|["']$/g, '').trim();
    const existing = nodeMap.get(id);
    if (existing) {
      if (cleaned && existing.label === id) existing.label = cleaned;
      return;
    }
    nodeMap.set(id, { id, label: cleaned || id });
  };

  const edges: ParsedEdge[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const edgeMatch = line.match(
      /^([A-Za-z0-9_]+)(?:\["([^"]+)"\]|\[([^\]]+)\]|\(([^)]+)\))?\s*(?:-->|->|-.->|==>)\s*(?:\|([^|]+)\|\s*)?([A-Za-z0-9_]+)(?:\["([^"]+)"\]|\[([^\]]+)\]|\(([^)]+)\))?$/,
    );
    if (edgeMatch) {
      const fromId = edgeMatch[1];
      const fromLabel = edgeMatch[2] ?? edgeMatch[3] ?? edgeMatch[4];
      const edgeLabel = edgeMatch[5]?.trim();
      const toId = edgeMatch[6];
      const toLabel = edgeMatch[7] ?? edgeMatch[8] ?? edgeMatch[9];
      ensureNode(fromId, fromLabel);
      ensureNode(toId, toLabel);
      edges.push({ from: fromId, to: toId, label: edgeLabel });
      continue;
    }
    const nodeMatch = line.match(
      /^([A-Za-z0-9_]+)(?:\["([^"]+)"\]|\[([^\]]+)\]|\(([^)]+)\))$/,
    );
    if (nodeMatch) {
      ensureNode(nodeMatch[1], nodeMatch[2] ?? nodeMatch[3] ?? nodeMatch[4]);
      continue;
    }
    // Unsupported Mermaid directive — fall back to clean source code view
    return null;
  }

  const nodes = Array.from(nodeMap.values());
  if (nodes.length === 0 || nodes.length > 24) return null;
  return { direction, nodes, edges };
}

function MermaidFlowchart({ source }: { source: string }) {
  const [showSource, setShowSource] = useState(false);
  const parsed = parseSimpleFlowchart(source);

  if (!parsed) {
    return (
      <pre
        style={{
          margin: '6px 0',
          padding: 10,
          borderRadius: 8,
          background: 'rgba(20,16,28,0.08)',
          overflowX: 'auto',
          fontFamily: 'var(--mono)',
          fontSize: 12,
        }}
      >
        <code>{source}</code>
      </pre>
    );
  }

  // Assign topological-like layers so connected nodes flow left-to-right or top-to-bottom.
  const inDegree = new Map<string, number>();
  const outgoing = new Map<string, string[]>();
  for (const n of parsed.nodes) {
    inDegree.set(n.id, 0);
    outgoing.set(n.id, []);
  }
  for (const e of parsed.edges) {
    if (e.from !== e.to) {
      inDegree.set(e.to, (inDegree.get(e.to) ?? 0) + 1);
      outgoing.get(e.from)?.push(e.to);
    }
  }
  const layer = new Map<string, number>();
  const queue = parsed.nodes.filter((n) => (inDegree.get(n.id) ?? 0) === 0).map((n) => n.id);
  const visited = new Set<string>();
  for (const id of queue) layer.set(id, 0);
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const curLayer = layer.get(id) ?? 0;
    for (const next of outgoing.get(id) ?? []) {
      const prev = layer.get(next) ?? 0;
      if (curLayer + 1 > prev && curLayer < parsed.nodes.length) {
        layer.set(next, curLayer + 1);
      }
      if (!visited.has(next)) queue.push(next);
    }
  }
  parsed.nodes.forEach((n, idx) => {
    if (!layer.has(n.id)) layer.set(n.id, idx % 3);
  });

  const columns = new Map<number, ParsedNode[]>();
  for (const n of parsed.nodes) {
    const l = layer.get(n.id) ?? 0;
    const arr = columns.get(l) ?? [];
    arr.push(n);
    columns.set(l, arr);
  }
  const sortedLayers = Array.from(columns.keys()).sort((a, b) => a - b);

  const nodeW = 196;
  const nodeH = 44;
  const gapX = parsed.direction === 'LR' ? 68 : 28;
  const gapY = parsed.direction === 'LR' ? 22 : 52;
  const pad = 20;

  const positions = new Map<string, { x: number; y: number }>();
  let maxRow = 1;
  sortedLayers.forEach((l) => {
    maxRow = Math.max(maxRow, (columns.get(l) ?? []).length);
  });

  sortedLayers.forEach((l, li) => {
    const list = columns.get(l) ?? [];
    list.forEach((n, ni) => {
      if (parsed.direction === 'LR') {
        const totalH = list.length * nodeH + (list.length - 1) * gapY;
        const maxH = maxRow * nodeH + (maxRow - 1) * gapY;
        positions.set(n.id, {
          x: pad + li * (nodeW + gapX),
          y: pad + (maxH - totalH) / 2 + ni * (nodeH + gapY),
        });
      } else {
        const totalW = list.length * nodeW + (list.length - 1) * gapX;
        const maxW = maxRow * nodeW + (maxRow - 1) * gapX;
        positions.set(n.id, {
          x: pad + (maxW - totalW) / 2 + ni * (nodeW + gapX),
          y: pad + li * (nodeH + gapY),
        });
      }
    });
  });

  const width =
    parsed.direction === 'LR'
      ? pad * 2 + sortedLayers.length * nodeW + Math.max(0, sortedLayers.length - 1) * gapX
      : pad * 2 + maxRow * nodeW + Math.max(0, maxRow - 1) * gapX;
  const height =
    parsed.direction === 'LR'
      ? pad * 2 + maxRow * nodeH + Math.max(0, maxRow - 1) * gapY
      : pad * 2 + sortedLayers.length * nodeH + Math.max(0, sortedLayers.length - 1) * gapY;

  const markerId = `prix-arrow-${parsed.nodes.length}-${parsed.edges.length}`;

  return (
    <div
      style={{
        margin: '8px 0',
        border: '1px solid var(--line)',
        borderRadius: 10,
        background: 'var(--paper)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          padding: '6px 10px',
          borderBottom: '1px solid var(--line)',
          background: 'rgba(120,120,140,0.06)',
          fontSize: 11,
          fontFamily: 'var(--mono)',
          color: 'var(--soft)',
        }}
      >
        <span>Dependency Flow ({parsed.nodes.length} nodes · {parsed.edges.length} edges)</span>
        <button
          type="button"
          className="button outline small"
          style={{ padding: '2px 8px', fontSize: 11, minHeight: 24 }}
          onClick={() => setShowSource((v) => !v)}
        >
          {showSource ? 'Diagram' : 'Source'}
        </button>
      </div>
      {showSource ? (
        <pre
          style={{
            margin: 0,
            padding: 10,
            overflowX: 'auto',
            fontFamily: 'var(--mono)',
            fontSize: 12,
          }}
        >
          <code>{source}</code>
        </pre>
      ) : (
        <div style={{ overflowX: 'auto', padding: 6 }}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            width={Math.min(width, 760)}
            style={{ display: 'block', maxWidth: '100%', height: 'auto' }}
            role="img"
            aria-label="Repository dependency flowchart"
          >
            <defs>
              <marker
                id={markerId}
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="var(--soft, #666)" />
              </marker>
            </defs>
            {parsed.edges.map((e, i) => {
              const from = positions.get(e.from);
              const to = positions.get(e.to);
              if (!from || !to) return null;
              const x1 = parsed.direction === 'LR' ? from.x + nodeW : from.x + nodeW / 2;
              const y1 = parsed.direction === 'LR' ? from.y + nodeH / 2 : from.y + nodeH;
              const x2 = parsed.direction === 'LR' ? to.x : to.x + nodeW / 2;
              const y2 = parsed.direction === 'LR' ? to.y + nodeH / 2 : to.y;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              const d =
                parsed.direction === 'LR'
                  ? `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`
                  : `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
              return (
                <g key={`${e.from}-${e.to}-${i}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke="var(--soft, #666)"
                    strokeWidth="1.5"
                    markerEnd={`url(#${markerId})`}
                  />
                  {e.label && (
                    <text
                      x={mx}
                      y={my - 5}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="var(--mono, monospace)"
                      fill="var(--soft, #666)"
                    >
                      {e.label}
                    </text>
                  )}
                </g>
              );
            })}
            {parsed.nodes.map((n) => {
              const pos = positions.get(n.id);
              if (!pos) return null;
              const shortLabel = n.label.length > 25 ? `…${n.label.slice(-24)}` : n.label;
              return (
                <g key={n.id}>
                  <rect
                    x={pos.x}
                    y={pos.y}
                    width={nodeW}
                    height={nodeH}
                    rx={8}
                    fill="var(--wash, rgba(120,120,140,0.08))"
                    stroke="var(--line, #8886)"
                    strokeWidth="1.2"
                  />
                  <title>{n.label}</title>
                  <text
                    x={pos.x + nodeW / 2}
                    y={pos.y + nodeH / 2 + 4}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontFamily="var(--mono, monospace)"
                    fill="var(--ink, currentColor)"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

export function SafeMarkdown({ content }: { content: string }) {
  const blocks: ReactNode[] = [];
  const lines = content.split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim().toLowerCase();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      const rawCode = codeLines.join('\n');
      if (lang === 'mermaid') {
        blocks.push(<MermaidFlowchart key={`mermaid-${blocks.length}`} source={rawCode} />);
      } else {
        blocks.push(
          <pre
            key={`code-${blocks.length}`}
            style={{
              margin: '6px 0',
              padding: 10,
              borderRadius: 8,
              background: 'rgba(20,16,28,0.08)',
              overflowX: 'auto',
              fontFamily: 'var(--mono)',
              fontSize: 12,
            }}
          >
            <code>{rawCode}</code>
          </pre>,
        );
      }
      continue;
    }
    if (/^[-*]\s+/.test(line.trim())) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(<li key={`li-${i}`}>{renderInline(lines[i].trim().replace(/^[-*]\s+/, ''), `li-${i}`)}</li>);
        i++;
      }
      blocks.push(<ul key={`ul-${blocks.length}`} style={{ margin: '4px 0', paddingLeft: 18 }}>{items}</ul>);
      continue;
    }
    if (/^\d+\.\s+/.test(line.trim())) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(<li key={`ol-${i}`}>{renderInline(lines[i].trim().replace(/^\d+\.\s+/, ''), `ol-${i}`)}</li>);
        i++;
      }
      blocks.push(<ol key={`ol-${blocks.length}`} style={{ margin: '4px 0', paddingLeft: 18 }}>{items}</ol>);
      continue;
    }
    const hm = line.match(/^(#{1,3})\s+(.*)$/);
    if (hm) {
      blocks.push(
        <div key={`h-${blocks.length}`} style={{ fontWeight: 700, margin: '8px 0 3px', fontSize: hm[1].length === 1 ? 15 : 13.5 }}>
          {renderInline(hm[2], `h-${i}`)}
        </div>,
      );
      i++;
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    blocks.push(
      <p key={`p-${blocks.length}`} style={{ margin: '4px 0', fontSize: 13, lineHeight: 1.48 }}>
        {renderInline(line, `p-${i}`)}
      </p>,
    );
    i++;
  }
  return <div>{blocks}</div>;
}
