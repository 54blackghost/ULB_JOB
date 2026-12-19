import { Globe2, Layers, MousePointerClick, Zap } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const benefits = [
  { icon: Layers, title: "Des opportunités centralisées", text: "Emplois, stages, bourses et formations rassemblés dans un seul espace." },
  { icon: Zap, title: "Une recherche simple et rapide", text: "Filtre par poste, compétence ou ville et trouve l'essentiel en quelques secondes." },
  { icon: Globe2, title: "Le Cameroun et l'Afrique", text: "Une plateforme pensée pour le Cameroun, avec une vision panafricaine." },
  { icon: MousePointerClick, title: "Un accès direct aux candidatures", text: "Postule avec ton profil et ton CV, puis suis la réponse du recruteur." },
];

export const BenefitsSection = () => {
  return (
    <section className="bg-muted py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading center eyebrow="Pourquoi ULB JOB ?" title="Plus qu'une plateforme, un accès aux opportunités." />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="relative rounded-3xl bg-card p-7 shadow-soft">
              <span className="absolute right-6 top-6 font-display text-sm font-bold text-border">0{i + 1}</span>
              <span className="grid size-12 place-items-center rounded-2xl bg-navy text-primary"><Icon className="size-6" aria-hidden /></span>
              <h3 className="mt-6 text-lg font-bold leading-snug text-navy">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export default BenefitsSection;