import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Eye } from "lucide-react";
import { toast } from "sonner";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { errorMessage } from "../../services/errors";
import * as api from "../../services/profile";
import { CollectionSection, Section } from "./CollectionSection";
import { EntityForm } from "./EntityForm";
import { Avatar, CvButton, FilePicker } from "./files";
import * as fields from "./fields";
import {
  EducationItem,
  ExperienceItem,
  LanguageItem,
  PortfolioItem,
  SkillItem,
} from "./ProfileItems";

const Toggle = ({ checked, label, text, onChange }) => (
  <label className="flex cursor-pointer items-start gap-3 text-sm">
    <input
      type="checkbox"
      className="mt-0.5 size-4 accent-primary"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
    <span>
      <strong>{label}</strong>
      <span className="mt-1 block text-muted-foreground">{text}</span>
    </span>
  </label>
);

const Editor = ({ data, userId }) => {
  const queryClient = useQueryClient();
  const { hash } = useLocation();
  const { profile, contact } = data;

  // Les suggestions de « Mon compte » mènent directement à la bonne section.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  /** Exécute une action puis recharge le profil et le compteur. */
  const then = async (promise) => {
    await promise;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["profile", userId] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard", userId] }),
    ]);
  };
  const submit = (action) => async (values) => {
    await then(action(userId, values));
    toast.success("Modifications enregistrées.");
  };
  const toggle = (action, name) => async (checked) => {
    try {
      await then(action(userId, { [name]: checked }));
      toast.success("Préférence enregistrée.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="page-width section">
      <div className="mb-8 flex flex-wrap justify-between gap-3">
        <Link to="/account" className="section-link">
          <ChevronLeft />
          Mon compte
        </Link>
        <Button asChild variant="outline">
          <Link to={`/profiles/${userId}`}>
            <Eye />
            Voir mon profil
          </Link>
        </Button>
      </div>

      <div className="mb-8 rounded-lg bg-muted p-5">
        <Toggle
          checked={profile.is_public}
          label="Rendre mon profil visible"
          text="Les membres connectés peuvent consulter ton profil. Ton téléphone, ton email et ton CV restent privés."
          onChange={toggle(api.updateProfile, "is_public")}
        />
      </div>

      <Section id="photo" title="Photo de profil">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar url={profile.avatar_url} />
          <FilePicker
            bucket="avatars"
            label="Photo de profil"
            current={profile.avatar_url}
            onChange={(file) => then(api.changeAvatar(userId, file, profile.avatar_url))}
          />
        </div>
      </Section>

      <Section id="informations" title="Informations professionnelles">
        <EntityForm
          id="profile"
          fields={fields.profileFields}
          initial={profile}
          onSubmit={submit(api.updateProfile)}
        />
      </Section>

      <CollectionSection
        id="competences"
        title="Compétences"
        hint="Ajoute au moins cinq compétences pour améliorer ta visibilité."
        empty="Aucune compétence pour le moment."
        items={data.skills}
        itemKey="skill_id"
        itemLabel="name"
        fields={fields.skillFields}
        onSave={(values, item) => then(api.saveSkill(userId, values, item))}
        onDelete={(item) => then(api.deleteSkill(userId, item))}
      >
        {(item) => <SkillItem item={item} />}
      </CollectionSection>

      <CollectionSection
        id="experiences"
        title="Expériences professionnelles"
        hint="Stages, projets et engagements associatifs comptent aussi."
        empty="Aucune expérience pour le moment."
        items={data.experiences}
        itemKey="id"
        itemLabel="title"
        fields={fields.experienceFields}
        onSave={(values, item) => then(api.saveItem("experiences", userId, values, item))}
        onDelete={(item) => then(api.deleteItem("experiences", item))}
      >
        {(item) => <ExperienceItem item={item} />}
      </CollectionSection>

      <CollectionSection
        id="formations"
        title="Formations et diplômes"
        empty="Aucune formation pour le moment."
        items={data.education}
        itemKey="id"
        itemLabel="institution"
        fields={fields.educationFields}
        onSave={(values, item) => then(api.saveItem("education", userId, values, item))}
        onDelete={(item) => then(api.deleteItem("education", item))}
      >
        {(item) => <EducationItem item={item} />}
      </CollectionSection>

      <CollectionSection
        id="langues"
        title="Langues"
        empty="Aucune langue pour le moment."
        items={data.languages}
        itemKey="language"
        itemLabel="language"
        fields={fields.languageFields}
        onSave={(values, item) => then(api.saveLanguage(userId, values, item))}
        onDelete={(item) => then(api.deleteLanguage(userId, item))}
      >
        {(item) => <LanguageItem item={item} />}
      </CollectionSection>

      <CollectionSection
        id="portfolio"
        title="Portfolio"
        hint="Montre tes réalisations. Les images sont accessibles à toute personne qui a leur lien."
        empty="Aucune réalisation pour le moment."
        items={data.portfolios}
        itemKey="id"
        itemLabel="title"
        fields={fields.portfolioFields}
        onSave={(values, item) => then(api.savePortfolio(userId, values, item))}
        onDelete={(item) => then(api.deletePortfolio(item))}
      >
        {(item) => <PortfolioItem item={item} />}
      </CollectionSection>

      <Section
        id="cv"
        title="CV"
        hint="Privé : visible seulement par toi, l’administration et les recruteurs à qui tu l’envoies."
      >
        <div className="flex flex-wrap items-start gap-3">
          {contact.cv_path && <CvButton path={contact.cv_path} />}
          <FilePicker
            bucket="cvs"
            label="CV"
            current={contact.cv_path}
            onChange={(file) => then(api.changeCv(userId, file, contact.cv_path))}
          />
        </div>
      </Section>

      <Section
        id="coordonnees"
        title="Coordonnées privées"
        hint="Visibles par toi, l’administration et les recruteurs auprès desquels tu postules."
      >
        <EntityForm
          id="contact"
          fields={fields.contactFields}
          initial={contact}
          onSubmit={submit(api.updateContact)}
        />
        <div className="mt-7">
          <Toggle
            checked={contact.job_alerts}
            label="Recevoir les alertes d’offres"
            text="Une notification en direct quand une offre correspond à ton domaine ou à tes compétences. Inclus dans Starter et Pro."
            onChange={toggle(api.updateContact, "job_alerts")}
          />
        </div>
      </Section>
    </div>
  );
};

export const ProfileEditPage = () => {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["profile", user.id, "full"],
    queryFn: () => api.fetchFullProfile(user.id),
  });
  const complete = query.data?.profile && query.data.contact;

  return (
    <PublicLayout>
      <section className="page-title">
        <div className="page-width">
          <div className="eyebrow mb-3 text-muted-foreground">MON ESPACE</div>
          <h1>Mon profil</h1>
          <p>Présente ton parcours et mets tes compétences en valeur.</p>
        </div>
      </section>
      {complete ? (
        <Editor data={query.data} userId={user.id} />
      ) : query.isPending ? (
        <div role="status" className="page-width section">
          <span className="sr-only">Chargement…</span>
          <div className="h-72 animate-pulse rounded-lg bg-muted" />
        </div>
      ) : (
        <div role="alert" className="empty-state">
          <p className="mb-4">Ton profil n’a pas pu être chargé.</p>
          <Button onClick={() => void query.refetch()}>Réessayer</Button>
        </div>
      )}
    </PublicLayout>
  );
};
export default ProfileEditPage;
