import { Link } from "react-router-dom";

export const CTASection = () => {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-navy px-6 py-16 text-center sm:px-12 lg:py-24">
        <div className="absolute -left-20 -top-20 size-72 rounded-full bg-primary/20 blur-3xl" aria-hidden />
        <div className="absolute -bottom-24 -right-16 size-80 rounded-full bg-secondary blur-3xl" aria-hidden />
        <div className="relative mx-auto max-w-3xl">
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-navy-foreground sm:text-4xl lg:text-5xl">Ton avenir professionnel mérite de nouvelles opportunités.</h2>
          <p className="mt-5 text-base text-navy-foreground/70 sm:text-lg">Ne passe pas à côté de la prochaine opportunité qui pourrait changer ton parcours.</p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/jobs" className="rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5">Explorer les offres</Link>
            <Link to="/login" className="rounded-full border border-navy-foreground/25 px-7 py-3.5 text-sm font-semibold text-navy-foreground transition-colors hover:bg-navy-foreground/10">Rejoindre ULB JOB</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CTASection;