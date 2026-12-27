'use client';

import { useEffect, useRef, useState } from 'react';
import { SITE } from '@/lib/site';

/**
 * Animated waterfront sunset footer.
 * Sky clouds, walkers, animals, birds, and water shimmer animate via controllers/horizon.js.
 */
export function SiteFooter({ subpage = false }: { subpage?: boolean } = {}) {
  const p = subpage ? '/' : '';
  const imgRef = useRef<HTMLImageElement>(null);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setSceneReady(true);
    }
  }, []);

  return (
    <footer>
      <div className="wrap end-grid">
        <div>
          <a href={subpage ? '/' : '#top'} className="wordmark" aria-label="PRIX home">
            <svg className="wm-mark" viewBox="0 0 42 36" aria-hidden="true">
              <use href="#prix-path" />
            </svg>
            <svg className="wordmark-matrix" viewBox="0 0 224 70" aria-hidden="true">
              <use className="wm-dim" href="#prix-matrix-dim" />
              <use className="wm-lit" href="#prix-matrix-lit" />
            </svg>
          </a>
          <p>
            Open-source code review
            <br />
            for GitHub Actions.
          </p>
        </div>
        <div>
          <b>Explore</b>
          <a href={`${p}#workflow`}>Walkthrough</a>
          <a href={`${p}#explorer`}>Impact map</a>
          <a href={`${p}#setup`}>Workflow builder</a>
          <a href={subpage ? '/pricing' : '#pricing'}>Pricing</a>
        </div>
        <div>
          <b>Resources</b>
          <a
            href={`${SITE.repoUrl}#readme`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Documentation
          </a>
          <a href={`${p}#workflow-code`}>Workflow YAML</a>
          <a href={`${p}#faq`}>FAQ</a>
        </div>
        <div>
          <b>Project</b>
          <a
            href={SITE.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <a
            href={`${SITE.repoUrl}/issues`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Issues
          </a>
          <a href="#top">Back to top</a>
        </div>
      </div>
      <div className="wrap colophon">
        <span>© 2026 PRIX</span>
        <span>
          Built by the{' '}
          <a
            href={SITE.authorUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {SITE.author} ↗
          </a>
        </span>
      </div>
      <div className="horizon" aria-hidden="true">
        <div className="sunset" />
        <div className="horizon-scene" data-ready={sceneReady ? 'true' : 'false'}>
          <svg
            className="horizon-sky"
            viewBox="0 0 1800 505"
            width={1800}
            height={505}
            aria-hidden="true"
          />
          <img
            ref={imgRef}
            src="/assets/images/waterfront.svg?v=2"
            loading="eager"
            decoding="sync"
            fetchPriority="low"
            width={1800}
            height={505}
            alt=""
            onLoad={() => setSceneReady(true)}
            onError={() => setSceneReady(true)}
          />
          <svg
            className="horizon-live"
            viewBox="0 0 1800 505"
            width={1800}
            height={505}
            aria-hidden="true"
          />
        </div>
      </div>
    </footer>
  );
}
