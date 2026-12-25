/**
 * Integrations & supported languages marquee belt inside the opening hero frame.
 */
export function CompatBar() {
  return (
    <aside className="compat" aria-label="Integrations and supported languages">
      <div className="wrap ribbon">
        <span className="works">Works with</span>
        <div
          className="belt"
          role="group"
          aria-label="Supported integrations and languages"
        >
          <div className="belt-track">
            <div className="partners">
              <span className="github">
                <svg className="brand" aria-hidden="true">
                  <use href="#github" />
                </svg>
                GitHub<span>Actions</span>
              </span>
              <span className="openai">
                <svg className="brand" aria-hidden="true">
                  <use href="#openai" />
                </svg>
                OpenAI
              </span>
              <span className="groq">groq</span>
              <span className="ts">
                <svg className="brand" aria-hidden="true">
                  <use href="#typescript" />
                </svg>
                TypeScript
              </span>
              <span className="python">
                <svg className="brand" aria-hidden="true">
                  <use href="#python" />
                </svg>
                Python
              </span>
              <span className="go" role="img" aria-label="Go">
                <svg className="brand" aria-hidden="true">
                  <use href="#go" />
                </svg>
              </span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
