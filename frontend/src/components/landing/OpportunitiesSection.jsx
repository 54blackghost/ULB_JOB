import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, GraduationCap, Laptop, Award, BookOpen, Users } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const cards = [
  { icon: Briefcase, title: "Emploi", category: "emploi", text: "Des postes en CDI, CDD et contrats locaux dans tous les secteurs." },
  { icon: GraduationCap, title: "Stage", category: "stage", text: "Des stages pour apprendre, te former et lancer ton parcours." },
  { icon: Users, title: "Freelance", category: "freelance", text: "Des missions ponctuelles pour valoriser tes compétences." },
  { icon: Laptop, title: "Télétravail", category: "teletravail", text: "Des opportunités à distance, ouvertes au-delà des frontières." },
  { icon: Award, title: "Bourses", category: "bourses", text: "Des bourses d'études et programmes pour aller plus loin." },
  { icon: BookOpen, title: "Formations", category: "formations", text: "Des formations professionnelles pour renforcer ton profil." },
];

export const OpportunitiesSection = () => {
  return (
    <section id="services" className="scroll-mt-20 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading eyebrow="Nos opportunités" title="Explore les opportunités qui correspondent à ton ambition." />
          <Link to="/jobs" className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-muted sm:self-auto">
            Voir toutes les opportunités <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ icon: Icon, title, text, category }) => (
            <Link key={title} to="/jobs" search={{ category }} className="group rounded-3xl border border-border bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lift">
              <span className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-6" aria-hidden />
              </span>
              <h3 className="mt-6 text-xl font-bold text-navy">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-foreground">
                Découvrir <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
export default OpportunitiesSection;
