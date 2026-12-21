import { contactLine, sections } from "./content";

/** Aperçu du CV. Même contenu et même ordre que le PDF. */
export const CvPreview = ({ cv }) => (
  <div
    role="region"
    aria-label="Aperçu du CV"
    className="rounded-lg border border-border bg-white p-6 text-sm break-words text-navy shadow-sm sm:p-9"
  >
    <p className="text-2xl font-extrabold">{cv.full_name || "Ton nom"}</p>
    {cv.headline && <p className="mt-1 text-base text-muted-foreground">{cv.headline}</p>}
    <p className="mt-2 text-xs text-muted-foreground">{contactLine(cv)}</p>
    {sections(cv).map((section) => (
      <section key={section.title} className="mt-6">
        <h3 className="border-b border-navy pb-1 text-xs font-extrabold uppercase">
          {section.title}
        </h3>
        {section.items.map((item, i) => (
          <div key={i} className="mt-3">
            {item.heading && <p className="font-bold">{item.heading}</p>}
            {item.meta && <p className="text-xs text-muted-foreground">{item.meta}</p>}
            {item.text && <p className="mt-1 leading-relaxed whitespace-pre-line">{item.text}</p>}
          </div>
        ))}
      </section>
    ))}
  </div>
);
