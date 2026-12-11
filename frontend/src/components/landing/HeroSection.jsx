import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Search } from "lucide-react";
import Navbar from "../landing/Navbar";
import AboutSection from '../landing/AboutSection';
import OpportunitiesSection from "../landing/OpportunitiesSection";
import CVSection from "./CVSection";
import { Footer } from "../../components/Footer";
import BenefitsSection from "./BenefitsSection";
import CTASection from "./CTASection";
import CareerAdviceSection from "./CareerAdviceSection";
import ContactSection from "./ContactSection";


const badges = ["Emploi", "Stage", "Freelance", "Télétravail"];

export const HeroSection = () => {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");

  const onSubmit = (e) => {
    e.preventDefault();
    const search = {};
    if (q.trim()) search.q = q.trim();
    if (location.trim()) search.location = location.trim();
    void navigate({ to: "/jobs", search });
  };

  return (
    <> <Navbar />
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-8 lg:pb-24 lg:pt-16">
        <div className="animate-fade-up">
          <p className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            <span className="size-1.5 rounded-full bg-success" /> Des talents. Des opportunités. Un continent.
          </p>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-navy sm:text-5xl lg:text-6xl">
            Le prochain chapitre de ta carrière <span className="text-primary">commence ici.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Découvre des offres d'emploi, des stages et des opportunités professionnelles au Cameroun et partout en Afrique.
          </p>
        </div>

        <div className="relative animate-fade-up [animation-delay:150ms]">
          <div className="absolute -right-10 -top-10 size-64 rounded-full bg-accent blur-2xl" aria-hidden />
          <img
            src="./src/assets/images/hero1.jpg"
            alt="Jeunes professionnels africains travaillant ensemble dans un bureau moderne"
            width={1792}
            height={1008}
            fetchPriority="high"
            className="relative aspect-[4/3] w-full rounded-3xl object-cover shadow-lift lg:aspect-[5/4]" />
          <div className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-lift sm:left-8">
            <span className="grid size-10 place-items-center rounded-xl bg-navy font-display text-sm font-bold text-navy-foreground">CM</span>
            <div>
              <p className="font-display text-sm font-bold text-navy">Lancement au Cameroun</p>
              <p className="text-xs text-muted-foreground">Bientôt partout en Afrique</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <AboutSection />


    <OpportunitiesSection />

    <BenefitsSection />

   <CVSection />

   <CareerAdviceSection />
   

    <CTASection />

    <ContactSection />

    <Footer />


    </>
  );
}
export default HeroSection;
