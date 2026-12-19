import { useState } from "react";
import { CheckCircle2, Mail, MapPin } from "lucide-react";
import { SectionHeading } from "./SectionHeading";
import { SocialLinks } from "./SocialLinks";
import { sendContactMessage } from "../../services/site";

const field = "w-full rounded-xl border border-input bg-background px-4 py-3 text-sm text-navy outline-hidden transition focus:border-primary focus:ring-3 focus:ring-primary/20";

export const ContactSection = ({ headingLevel = "h2" }) => {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const onSubmit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const message = Object.fromEntries(
      ["name", "email", "subject", "message"].map((key) => [key, form.get(key).trim()]),
    );
    setError("");
    setBusy(true);
    try {
      await sendContactMessage(message);
      setSent(true);
    } catch (err) {
      console.error(err);
      setError("Ton message n'a pas pu être envoyé. Vérifie les champs puis réessaie.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="contact" className="scroll-mt-20 pb-20 lg:pb-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:gap-20 lg:px-8">
        <div>
          <SectionHeading as={headingLevel} eyebrow="Contact" title="Restons en contact." />
          <p className="mt-6 text-base leading-relaxed text-muted-foreground sm:text-lg">Une question, une suggestion ou une opportunité à partager ? Écris-nous, l'équipe ULB JOB te répondra.</p>
          <ul className="mt-8 grid gap-4 text-sm text-navy">
            <li className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground"><MapPin className="size-5" /></span>Cameroun · Afrique</li>
            <li className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground"><Mail className="size-5" /></span>Via le formulaire ci-contre</li>
          </ul>
          <div className="mt-8"><SocialLinks /></div>
        </div>
        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
          {sent ? (
            <div role="status" className="flex flex-col items-center py-12 text-center">
              <CheckCircle2 className="size-14 text-success" />
              <h3 className="mt-4 text-2xl font-bold text-navy">Message envoyé !</h3>
              <p className="mt-2 text-sm text-muted-foreground">Merci pour ton message. Nous te répondrons dès que possible.</p>
              <button type="button" onClick={() => setSent(false)} className="mt-6 text-sm font-semibold text-accent-foreground underline-offset-4 hover:underline">Envoyer un autre message</button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium text-navy">Nom<input required maxLength={120} name="name" autoComplete="name" className={field} /></label>
                <label className="grid gap-1.5 text-sm font-medium text-navy">Adresse email<input required type="email" maxLength={254} name="email" autoComplete="email" className={field} /></label>
              </div>
              <label className="grid gap-1.5 text-sm font-medium text-navy">Sujet<input required maxLength={160} name="subject" className={field} /></label>
              <label className="grid gap-1.5 text-sm font-medium text-navy">Message<textarea required maxLength={5000} name="message" rows={5} className={field} /></label>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <button type="submit" disabled={busy} className="mt-2 disabled:opacity-50 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5">{busy ? "Envoi…" : "Envoyer"}</button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
export default ContactSection;