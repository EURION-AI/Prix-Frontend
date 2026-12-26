'use client';

import { BOOT_INTRO_MARKUP } from '@/data/markup/bootIntro';

/**
 * Intro boot sequence overlay (PCB wire beams, 3D extruded octagon wafer, dot-matrix PRIX).
 * Driven entirely by controllers/motion.js + GSAP ScrollTrigger.
 */
export function BootIntro() {
  return (
    <div
      style={{ display: 'contents' }}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: BOOT_INTRO_MARKUP }}
    />
  );
}
