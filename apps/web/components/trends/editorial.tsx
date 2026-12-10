import type { EditorialFaq, EditorialSection } from "../../lib/trends/editorial";

/**
 * Rendered "read this page" sections. Always visible HTML (never comment-only)
 * so the copy travels with the page it describes.
 */
export function EditorialSections({ sections, lang }: { sections: EditorialSection[]; lang?: string }) {
  if (!sections.length) return null;
  return (
    <div className="t-prose" lang={lang}>
      {sections.map((s) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          <p>{s.copy}</p>
        </section>
      ))}
    </div>
  );
}

/** Visible FAQ; the matching FAQPage JSON-LD is emitted beside it by callers. */
export function EditorialFaqBlock({ items, heading = "FAQ", lang }: { items: EditorialFaq[]; heading?: string; lang?: string }) {
  if (!items.length) return null;
  return (
    <div className="t-prose" lang={lang}>
      <section>
        <h2>{heading}</h2>
        <div className="t-story-faq">
          {items.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>
                <h3>{f.q}</h3>
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
