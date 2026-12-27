import React from 'react';

export type AmbientVariant =
  | 'workflow'
  | 'features'
  | 'impact'
  | 'testimonials'
  | 'setup'
  | 'pricing'
  | 'dashboard';

/**
 * Subtle architectural SVG corner linework matching PRIX's existing `.faq-deco` visual language.
 * Pure CSS-animated, pointer-events: none, hidden on mobile, respects reduced motion & beam pause.
 */
export function SectionAmbient({ variant }: { variant: AmbientVariant }) {
  const isDark = variant === 'features' || variant === 'setup';

  return (
    <div
      className={`ambient-layer ambient-${variant}${isDark ? ' on-dark' : ''}`}
      aria-hidden="true"
    >
      {variant === 'workflow' && (
        <>
          <svg className="amb-svg amb-tr" viewBox="0 0 340 220" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M348 34 H240 Q226 34 216 44 L174 86 Q164 96 150 96 H68" />
              <path pathLength={1} d="M348 82 H276 Q262 82 252 92 L222 122 Q212 132 198 132 H138" />
            </g>
            <path className="amb-pulse p1" pathLength={1} d="M348 34 H240 Q226 34 216 44 L174 86 Q164 96 150 96 H68" />
            <path className="amb-pulse p2" pathLength={1} d="M348 82 H276 Q262 82 252 92 L222 122 Q212 132 198 132 H138" />
            <circle cx="68" cy="96" r="4" className="amb-ring" />
            <circle cx="68" cy="96" r="1.8" className="amb-dot" />
            <circle cx="138" cy="132" r="3.5" className="amb-ring" />
            <circle cx="138" cy="132" r="1.5" className="amb-dot" />
            <path className="amb-cross" d="M266 56 h8 m-4 -4 v8 M152 54 h7 m-3.5 -3.5 v7" />
          </svg>
          <svg className="amb-svg amb-bl" viewBox="0 0 300 180" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M-8 142 H98 Q112 142 122 132 L162 92 Q172 82 186 82 H242" />
            </g>
            <path className="amb-pulse p3" pathLength={1} d="M-8 142 H98 Q112 142 122 132 L162 92 Q172 82 186 82 H242" />
            <circle cx="242" cy="82" r="4" className="amb-ring" />
            <circle cx="242" cy="82" r="1.7" className="amb-dot" />
            <path className="amb-cross" d="M62 114 h8 m-4 -4 v8" />
          </svg>
        </>
      )}

      {variant === 'features' && (
        <>
          <svg className="amb-svg amb-tl" viewBox="0 0 320 220" fill="none">
            <g className="amb-lines">
              <circle cx="0" cy="0" r="118" />
              <circle cx="0" cy="0" r="176" strokeDasharray="4 10" />
            </g>
            <path className="amb-pulse p1" pathLength={1} d="M118 0 A118 118 0 0 1 0 118" />
            <circle cx="83" cy="83" r="4" className="amb-ring" />
            <circle cx="83" cy="83" r="1.8" className="amb-dot" />
            <path className="amb-cross" d="M148 56 h8 m-4 -4 v8 M44 148 h8 m-4 -4 v8" />
          </svg>
          <svg className="amb-svg amb-br" viewBox="0 0 320 200" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M328 158 H222 Q208 158 198 148 L156 106 Q146 96 132 96 H72" />
              <path pathLength={1} d="M328 112 H256 Q242 112 232 102 L206 76" />
            </g>
            <path className="amb-pulse p2" pathLength={1} d="M328 158 H222 Q208 158 198 148 L156 106 Q146 96 132 96 H72" />
            <circle cx="72" cy="96" r="4" className="amb-ring" />
            <circle cx="72" cy="96" r="1.8" className="amb-dot" />
            <circle cx="206" cy="76" r="3.4" className="amb-ring" />
            <circle cx="206" cy="76" r="1.5" className="amb-dot" />
          </svg>
        </>
      )}

      {variant === 'impact' && (
        <>
          <svg className="amb-svg amb-tl" viewBox="0 0 300 200" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M-8 42 H88 Q102 42 112 52 L144 84 Q154 94 168 94 H232" />
              <circle cx="0" cy="0" r="168" strokeDasharray="3 11" />
            </g>
            <path className="amb-pulse p1" pathLength={1} d="M-8 42 H88 Q102 42 112 52 L144 84 Q154 94 168 94 H232" />
            <circle cx="232" cy="94" r="4" className="amb-ring" />
            <circle cx="232" cy="94" r="1.8" className="amb-dot" />
            <path className="amb-cross" d="M62 126 h8 m-4 -4 v8" />
          </svg>
          <svg className="amb-svg amb-br" viewBox="0 0 280 180" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M288 136 H184 Q170 136 160 126 L128 94 H62" />
            </g>
            <path className="amb-pulse p4" pathLength={1} d="M288 136 H184 Q170 136 160 126 L128 94 H62" />
            <circle cx="62" cy="94" r="3.8" className="amb-ring" />
            <circle cx="62" cy="94" r="1.6" className="amb-dot" />
            <path className="amb-cross" d="M204 82 h8 m-4 -4 v8" />
          </svg>
        </>
      )}

      {variant === 'testimonials' && (
        <>
          <svg className="amb-svg amb-tr" viewBox="0 0 280 180" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M288 46 H194 Q180 46 170 56 L138 88 H74" />
            </g>
            <path className="amb-pulse p2" pathLength={1} d="M288 46 H194 Q180 46 170 56 L138 88 H74" />
            <circle cx="74" cy="88" r="3.8" className="amb-ring" />
            <circle cx="74" cy="88" r="1.7" className="amb-dot" />
            <path className="amb-cross" d="M214 94 h8 m-4 -4 v8" />
          </svg>
          <svg className="amb-svg amb-bl" viewBox="0 0 260 180" fill="none">
            <g className="amb-lines">
              <circle cx="0" cy="180" r="108" />
              <circle cx="0" cy="180" r="154" strokeDasharray="3 10" />
            </g>
            <path className="amb-pulse p3" pathLength={1} d="M0 72 A108 108 0 0 1 108 180" />
            <circle cx="76" cy="104" r="3.8" className="amb-ring" />
            <circle cx="76" cy="104" r="1.6" className="amb-dot" />
          </svg>
        </>
      )}

      {variant === 'setup' && (
        <>
          <svg className="amb-svg amb-tr" viewBox="0 0 320 200" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M328 40 H220 Q206 40 196 50 L158 88 Q148 98 134 98 H78" />
              <path pathLength={1} d="M328 84 H256 Q242 84 232 94 L208 118" />
            </g>
            <path className="amb-pulse p1" pathLength={1} d="M328 40 H220 Q206 40 196 50 L158 88 Q148 98 134 98 H78" />
            <circle cx="78" cy="98" r="4" className="amb-ring" />
            <circle cx="78" cy="98" r="1.8" className="amb-dot" />
            <path className="amb-cross" d="M242 62 h8 m-4 -4 v8 M142 46 h8 m-4 -4 v8" />
          </svg>
          <svg className="amb-svg amb-bl" viewBox="0 0 280 180" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M-8 138 H92 Q106 138 116 128 L148 96 H204" />
            </g>
            <path className="amb-pulse p2" pathLength={1} d="M-8 138 H92 Q106 138 116 128 L148 96 H204" />
            <circle cx="204" cy="96" r="3.6" className="amb-ring" />
            <circle cx="204" cy="96" r="1.6" className="amb-dot" />
          </svg>
        </>
      )}

      {variant === 'pricing' && (
        <>
          <svg className="amb-svg amb-tl" viewBox="0 0 320 200" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M-8 44 H96 Q110 44 120 54 L156 90 Q166 100 180 100 H242" />
              <path pathLength={1} d="M-8 90 H68 Q82 90 92 100 L118 126" />
            </g>
            <path className="amb-pulse p1" pathLength={1} d="M-8 44 H96 Q110 44 120 54 L156 90 Q166 100 180 100 H242" />
            <circle cx="242" cy="100" r="4" className="amb-ring" />
            <circle cx="242" cy="100" r="1.8" className="amb-dot" />
            <circle cx="118" cy="126" r="3.4" className="amb-ring" />
            <circle cx="118" cy="126" r="1.5" className="amb-dot" />
          </svg>
          <svg className="amb-svg amb-br" viewBox="0 0 320 210" fill="none">
            <g className="amb-lines">
              <circle cx="320" cy="210" r="118" />
              <circle cx="320" cy="210" r="168" strokeDasharray="4 11" />
            </g>
            <path className="amb-pulse p4" pathLength={1} d="M202 210 A118 118 0 0 1 320 92" />
            <circle cx="236" cy="126" r="4" className="amb-ring" />
            <circle cx="236" cy="126" r="1.8" className="amb-dot" />
            <path className="amb-cross" d="M180 144 h8 m-4 -4 v8" />
          </svg>
        </>
      )}
      {variant === 'dashboard' && (
        <>
          <svg className="amb-svg amb-tr" viewBox="0 0 340 220" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M348 30 H238 Q224 30 214 40 L174 80 Q164 90 150 90 H82" />
              <path pathLength={1} d="M348 76 H276 Q262 76 252 86 L224 114 Q214 124 200 124 H142" />
            </g>
            <path className="amb-pulse p1" pathLength={1} d="M348 30 H238 Q224 30 214 40 L174 80 Q164 90 150 90 H82" />
            <path className="amb-pulse p2" pathLength={1} d="M348 76 H276 Q262 76 252 86 L224 114 Q214 124 200 124 H142" />
            <circle cx="82" cy="90" r="4" className="amb-ring" />
            <circle cx="82" cy="90" r="1.8" className="amb-dot" />
            <circle cx="142" cy="124" r="3.4" className="amb-ring" />
            <circle cx="142" cy="124" r="1.5" className="amb-dot" />
            <path className="amb-cross" d="M274 52 h8 m-4 -4 v8 M146 48 h7 m-3.5 -3.5 v7" />
          </svg>
          <svg className="amb-svg amb-ml" viewBox="0 0 260 220" fill="none">
            <g className="amb-lines">
              <circle cx="0" cy="110" r="102" />
              <circle cx="0" cy="110" r="148" strokeDasharray="3 11" />
            </g>
            <path className="amb-pulse p3" pathLength={1} d="M0 8 A102 102 0 0 1 0 212" />
            <circle cx="102" cy="110" r="3.8" className="amb-ring" />
            <circle cx="102" cy="110" r="1.7" className="amb-dot" />
            <path className="amb-cross" d="M62 46 h8 m-4 -4 v8" />
          </svg>
          <svg className="amb-svg amb-br" viewBox="0 0 320 200" fill="none">
            <g className="amb-lines">
              <path pathLength={1} d="M328 152 H222 Q208 152 198 142 L158 102 Q148 92 134 92 H76" />
              <path pathLength={1} d="M328 106 H256 Q242 106 232 96 L206 70" />
            </g>
            <path className="amb-pulse p4" pathLength={1} d="M328 152 H222 Q208 152 198 142 L158 102 Q148 92 134 92 H76" />
            <circle cx="76" cy="92" r="4" className="amb-ring" />
            <circle cx="76" cy="92" r="1.8" className="amb-dot" />
            <circle cx="206" cy="70" r="3.4" className="amb-ring" />
            <circle cx="206" cy="70" r="1.5" className="amb-dot" />
          </svg>
        </>
      )}
    </div>
  );
}
