import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "./SectionHeading";
import interview from "../../assets/images/interview.jpg";
import cv from "../../assets/images/cv.jpg";
import skills from "../../assets/images/skills.jpg";
import hero1 from "../../assets/images/hero1.jpg";
const posts = [
  { img: interview, tag: "Entretien", title: "Comment réussir son entretien d'embauche ?" },
  { img: cv, tag: "CV", title: "Comment construire un CV professionnel ?" },
  { img: skills, tag: "Compétences", title: "Les compétences recherchées sur le marché africain." },
  { img: hero1, tag: "Recherche", title: "Comment réussir sa recherche d'emploi ?" },
];

export const CareerAdviceSection = () => {
  return (
    <section className="bg-muted py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading eyebrow="Conseils carrière" title="Prépare-toi à saisir les bonnes opportunités." />
          <Link to="/career-advice" className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-navy-foreground sm:self-auto">
            Tous les conseils <ArrowRight className="size-4" />
          </Link>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Articles de démonstration — contenus à venir.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {posts.map((p) => (
            <Link key={p.title} to="/career-advice" className="group overflow-hidden rounded-3xl bg-card shadow-soft transition-shadow hover:shadow-lift">
              <div className="overflow-hidden">
                <img src={p.img} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <div className="p-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-accent-foreground">{p.tag} · Démo</span>
                <h3 className="mt-2 font-bold leading-snug text-navy">{p.title}</h3>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
export default CareerAdviceSection;