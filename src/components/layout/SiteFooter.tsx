'use client';

/**
 * Animated waterfront sunset footer.
 * Sky clouds, walkers, animals, birds, and water shimmer animate via controllers/horizon.js.
 */
export function SiteFooter({ subpage = false }: { subpage?: boolean } = {}) {
  const p = subpage ? '/' : '';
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
            href="https://github.com/Rachit-Tiwari-7/PRIX#readme"
            target="_blank"
            rel="noopener noreferrer"
          >
            Documentation
          </a>
          <a
            href="https://github.com/Rachit-Tiwari-7/PRIX/blob/main/action.yml"
            target="_blank"
            rel="noopener noreferrer"
          >
            Action inputs
          </a>
          <a href={`${p}#faq`}>FAQ</a>
        </div>
        <div>
          <b>Project</b>
          <a
            href="https://github.com/Rachit-Tiwari-7/PRIX"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <a
            href="https://github.com/Rachit-Tiwari-7/PRIX/issues"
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
          Built by{' '}
          <a
            href="https://github.com/Rachit-Tiwari-7"
            target="_blank"
            rel="noopener noreferrer"
          >
            Rachit Tiwari ↗
          </a>
        </span>
      </div>
      <div className="horizon" aria-hidden="true">
        <div className="sunset" />
        <div className="horizon-scene">
          <svg
            className="horizon-sky"
            viewBox="0 0 1800 505"
            width={1800}
            height={505}
            aria-hidden="true"
          />
          <img
            src="/assets/images/waterfront.svg?v=2"
            loading="lazy"
            decoding="async"
            width={1800}
            height={505}
            alt=""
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
