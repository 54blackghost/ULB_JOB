import { Compass, DoorOpen, Rocket } from "lucide-react";
import { SectionHeading } from "./SectionHeading";
import about from "../../assets/images/about.jpg";

const values = [
  { icon: DoorOpen, title: "Accessibilité", text: "Des opportunités claires et faciles à consulter, depuis ton téléphone ou ton ordinateur." },
  { icon: Compass, title: "Opportunités", text: "Emplois, stages, missions et formations réunis au même endroit." },
  { icon: Rocket, title: "Ambition", text: "Donner plus de visibilité aux talents africains, du Cameroun à tout le continent." },
];

export const AboutSection = () => {
  return (
    <section id="about" className="scroll-mt-20 bg-muted py-20 lg:py-28">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:px-8">
        <div className="relative order-2 lg:order-1">
          <img src={about} alt="Jeune professionnelle camerounaise dans un bureau moderne" width={1152} height={1440} loading="lazy" className="aspect-[4/5] w-full max-w-md rounded-3xl object-cover shadow-lift sm:mx-auto lg:mx-0" />
          <div className="absolute -bottom-6 right-0 max-w-[15rem] rounded-2xl bg-navy p-5 text-navy-foreground shadow-lift sm:right-8 lg:-right-6">
            <p className="font-display text-base font-bold leading-snug">« Le talent africain mérite les meilleures opportunités. »</p>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <SectionHeading eyebrow="À propos" title="Nous connectons les talents aux opportunités." />
          <p className="mt-6 text-base leading-relaxed text-muted-foreground sm:text-lg">
            Trouver une opportunité professionnelle ne devrait pas être compliqué. ULB JOB rassemble les opportunités professionnelles dans un espace accessible, moderne et simple à utiliser. Nous souhaitons faciliter la rencontre entre les talents africains et les possibilités qui peuvent transformer leur avenir.
          </p>
          <ul className="mt-10 grid gap-5">
            {values.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 rounded-2xl bg-card p-5 shadow-soft">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"><Icon className="size-5" aria-hidden /></span>
                <div className="min-w-0">
                  <h3 className="font-bold text-navy">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
export default AboutSection;