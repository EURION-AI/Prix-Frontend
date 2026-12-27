import Image from 'next/image';
import type { ReactNode } from 'react';
import styles from './CommunityPanel.module.css';

interface CommunityPanelProps {
  artwork: 'affiliate' | 'feedback';
  title: ReactNode;
  intro: ReactNode;
  children: ReactNode;
}

const artworkSizes = '(max-width: 560px) 92vw, (max-width: 975px) 640px, (max-width: 1090px) 39vw, (max-width: 1535px) 42vw, 647px';

export function CommunityPanel({ artwork, title, intro, children }: CommunityPanelProps) {
  return (
    <div className={styles.panel}>
      <div className={styles.art} aria-hidden="true">
        <Image className={styles.lightArt} src={`/assets/images/community/${artwork}-light.webp`} alt="" fill sizes={artworkSizes} />
        <Image className={styles.darkArt} src={`/assets/images/community/${artwork}-dark.webp`} alt="" fill sizes={artworkSizes} />
        <span className={styles.brand}>
          <svg className={styles.brandMark} viewBox="0 0 42 36"><use href="#prix-path" /></svg>
          <svg className={styles.brandName} viewBox="0 0 224 70">
            <use className={styles.brandDots} href="#prix-matrix-dim" />
            <use href="#prix-matrix-lit" />
          </svg>
        </span>
      </div>
      <div className={styles.content}>
        <h1>{title}</h1>
        <p className={styles.intro}>{intro}</p>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
}
