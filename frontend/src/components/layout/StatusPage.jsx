import { Brand } from "./Brand";

/** Page simple pour les états : introuvable, accès refusé, erreur. */
export const StatusPage = ({ title, text, children }) => (
  <main className="grid min-h-screen place-items-center px-6 py-16 text-center">
    <div>
      <Brand />
      <h1 className="mt-10 text-3xl font-extrabold">{title}</h1>
      <p className="mt-3 text-muted-foreground">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  </main>
);
