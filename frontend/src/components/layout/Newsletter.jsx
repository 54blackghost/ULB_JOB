import { useState } from "react";
import { ArrowRight, Check, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { subscribeNewsletter } from "../../services/site";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await subscribeNewsletter(email);
      setDone(true);
      toast.success("Ton inscription est enregistrée.");
    } catch (error) {
      console.error(error);
      toast.error("L’inscription n’a pas pu être enregistrée. Vérifie ton adresse puis réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="newsletter">
      <div className="page-width newsletter-inner">
        <div>
          <div className="flex items-center gap-3">
            <Mail className="text-secondary" size={24} />
            <h2>La bonne opportunité, au bon moment.</h2>
          </div>
          <p>Laisse ton adresse pour être informé des nouvelles opportunités.</p>
        </div>
        <form onSubmit={submit}>
          <input
            className="field"
            type="email"
            aria-label="Votre adresse email"
            placeholder="Ton adresse email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setDone(false);
            }}
          />
          <Button type="submit" className="h-11" disabled={busy || done}>
            {done ? "Inscrit" : "M’inscrire"}
            {done ? <Check /> : <ArrowRight />}
          </Button>
        </form>
      </div>
    </section>
  );
}
