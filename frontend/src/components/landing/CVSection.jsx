import { CheckCircle2, FileText } from "lucide-react";
import cv from "../../assets/images/cv.jpg";
import { useSettings } from "../../services/site";


const points = ["Une mise en page claire et professionnelle", "Tes compétences mises en valeur", "Prêt à envoyer avec tes candidatures"];

export const CVSection = () => {
  const { cv_builder_url } = useSettings();
  return (
    <section className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] bg-accent p-6 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1 text-xs font-semibold text-accent-foreground"><FileText className="size-4" /> Création de CV</span>
            <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-navy sm:text-4xl lg:text-5xl">Ton CV est ton premier ambassadeur.</h2>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">Prépare un CV professionnel et donne plus de force à tes candidatures.</p>
            <ul className="mt-6 grid gap-3">
              {points.map((p) => (
                <li key={p} className="flex items-center gap-3 text-sm font-medium text-navy"><CheckCircle2 className="size-5 shrink-0 text-success" />{p}</li>
              ))}
            </ul>
            
              <a href={cv_builder_url} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex rounded-full bg-navy px-7 py-3.5 text-sm font-semibold text-navy-foreground shadow-lift transition-transform hover:-translate-y-0.5">
                Créer mon CV maintenant
              </a>
           
          </div>
          <div className="relative">
            <img src={cv} alt="Jeune professionnel relisant son CV" width={1152} height={1440} loading="lazy" className="aspect-[4/5] w-full rounded-3xl object-cover shadow-lift lg:aspect-square" />
            <div className="absolute -left-2 bottom-6 w-48 rounded-2xl bg-card p-4 shadow-lift sm:left-6">
              <div className="h-2 w-16 rounded bg-primary" />
              <div className="mt-3 h-2 w-full rounded bg-muted" />
              <div className="mt-2 h-2 w-4/5 rounded bg-muted" />
              <div className="mt-2 h-2 w-3/5 rounded bg-muted" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
export default CVSection;