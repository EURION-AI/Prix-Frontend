'use client';

/**
 * Crisp 5x7 dot-matrix LED glyph renderer matching the PRIX wordmark aesthetic.
 * Renders only lit dots (no empty grey background dots) for maximum clarity
 * and contrast in both light and dark modes.
 */

const GLYPHS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '.': ['00', '00', '00', '00', '00', '11', '11'],
  ',': ['00', '00', '00', '00', '01', '01', '10'],
  '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '€': ['00111', '01000', '11110', '01000', '11110', '01000', '00111'],
  '£': ['00110', '01001', '01000', '11110', '01000', '01000', '11111'],
  '₹': ['11111', '00010', '11111', '00100', '01000', '00100', '00010'],
};

const ROWS = 7;
const STEP = 10;
const CHAR_GAP = 10;
const DOT_R = 4.35;

export function DotMatrixPrice({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const chars = Array.from(value);
  const litDots: Array<{ cx: number; cy: number }> = [];

  let cursorX = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const glyph = GLYPHS[chars[i]];
    if (!glyph) {
      cursorX += STEP * 2;
      continue;
    }
    const cols = glyph[0].length;
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (glyph[r][c] === '1') {
          litDots.push({
            cx: cursorX + c * STEP + DOT_R,
            cy: r * STEP + DOT_R,
          });
        }
      }
    }
    cursorX += cols * STEP + (i < chars.length - 1 ? CHAR_GAP : 0);
  }

  const width = Math.max(cursorX, STEP);
  const height = (ROWS - 1) * STEP + DOT_R * 2;

  return (
    <span className={className ? `dot-price ${className}` : 'dot-price'} aria-label={value}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="dot-price-svg"
        role="img"
        aria-hidden="true"
      >
        <g className="dot-price-lit">
          {litDots.map((d, i) => (
            <circle key={i} cx={d.cx} cy={d.cy} r={DOT_R} />
          ))}
        </g>
      </svg>
    </span>
  );
}
