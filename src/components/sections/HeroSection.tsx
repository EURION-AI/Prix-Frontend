'use client';

import { HERO_MACHINE_SVG } from '@/data/markup/heroMachine';
import { HERO_AFTER_MACHINE, HERO_BEFORE_MACHINE } from '@/data/markup/heroShell';

const HERO_FULL_MARKUP = `${HERO_BEFORE_MACHINE}${HERO_MACHINE_SVG}${HERO_AFTER_MACHINE}`;

/**
 * Opening 3-panel hero section:
 * - Left: isometric octagon chip board (.machine) with live purple signal pulses & controls
 * - Top-right: OLED dot-matrix $25.00 / $0.00 readout with interactive "Try the fix" switch
 * - Bottom-right: warm stone CAD-drafted PRIX wireframe plate + "Add to GitHub" CTA
 */
export function HeroSection() {
  return (
    <div
      style={{ display: 'contents' }}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: HERO_FULL_MARKUP }}
    />
  );
}
