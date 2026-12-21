import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Globe, Mail, MapPin, Pencil, Phone } from "lucide-react";
import { PublicLayout } from "../../components/layout/PublicLayout";
import { Button } from "../../components/ui/button";
import { useAuth } from "../../context/AuthContext";
import { fetchFullProfile, recordProfileView } from "../../services/profile";
import { canAccessAdmin } from "../auth/roles";
import { ReportButton } from "../reports/ReportButton";
import { Avatar, CvButton } from "./files";
import { availabilityLabels, displayName } from "./fields";
import {
  EducationItem,
  ExperienceItem,
  LanguageItem,
  PortfolioItem,
  SkillItem,
} from "./ProfileItems";

const isId = (id) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

const List = ({ title, items, Item, itemKey = "id", grid = false }) =>
  items.length > 0 && (
    <section className="border-t border-border py-7">
      <h2 className="mb-4 text-lg font-extrabold">{title}</h2>
      <ul className={`grid gap-5 text-sm break-words ${grid ? "sm:grid-cols-2" : ""}`}>
        {items.map((item) => (
          <li key={item[itemKey]} className="min-w-0">
            <Item item={item} />
          </li>
        ))}
      </ul>
    </section>
  );

const ProfileContent = ({ data, own, canOpenCv }) => {
  const { profile, contact } = data;
  const links = [
    ["Site web", profile.website_url],
    ["LinkedIn", profile.linkedin_url],
    ["GitHub", profile.github_url],
  ].filter(([, url]) => url);
  return (
    <>
      <section className="page-title">
        <div className="page-width flex flex-wrap items-center gap-6">
          <Avatar url={profile.avatar_url} className="size-28" />
          <div className="min-w-0 flex-1 basis-60 break-words">
            <h1>{displayName(profile)}</h1>
            {profile.headline && <p className="font-semibold">{profile.headline}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.sector && <span className="tag">{profile.sector}</span>}
              {profile.experience_level && <span className="tag">{profile.experience_level}</span>}
              {profile.availability !== "unspecified" && (
                <span className="tag tag-new">{availabilityLabels[profile.availability]}</span>
              )}
            </div>
          </div>
          {own && (
            <Button asChild variant="outline">
              <Link to="/account/profile">
                <Pencil />
                Modifier
              </Link>
            </Button>
          )}
        </div>
      </section>
      <div className="page-width section">
        {own && !profile.is_public && (
          <p className="demo-notice mb-6">
            Ton profil est masqué : les autres membres ne peuvent pas le consulter.
          </p>
        )}
        <div className="flex flex-wrap gap-x-6 gap-y-3 pb-7 text-sm">
          {(profile.city || profile.country) && (
            <span className="flex items-center gap-2">
              <MapPin size={16} aria-hidden />
              {[profile.city, profile.country].filter(Boolean).join(", ")}
            </span>
          )}
          {links.map(([label, url]) => (
            <a
              key={label}
              className="flex items-center gap-2 underline"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Globe size={16} aria-hidden />
              {label}
            </a>
          ))}
          {contact?.contact_email && (
            <a
              className="flex min-w-0 items-center gap-2 break-all underline"
              href={`mailto:${contact.contact_email}`}
            >
              <Mail size={16} aria-hidden />
              {contact.contact_email}
            </a>
          )}
          {contact?.phone && (
            <a className="flex items-center gap-2 underline" href={`tel:${contact.phone}`}>
              <Phone size={16} aria-hidden />
              {contact.phone}
            </a>
          )}
        </div>
        {contact?.cv_path && canOpenCv && (
          <div className="pb-7">
            <CvButton path={contact.cv_path} />
          </div>
        )}
        {profile.bio && (
          <section className="border-t border-border py-7">
            <h2 className="mb-4 text-lg font-extrabold">Présentation</h2>
            <p className="text-sm leading-relaxed break-words whitespace-pre-line">{profile.bio}</p>
          </section>
        )}
        <List title="Compétences" items={data.skills} itemKey="skill_id" Item={SkillItem} grid />
        <List title="Expériences professionnelles" items={data.experiences} Item={ExperienceItem} />
        <List title="Formations et diplômes" items={data.education} Item={EducationItem} />
        <List title="Portfolio" items={data.portfolios} Item={PortfolioItem} />
        <List title="Langues" items={data.languages} itemKey="language" Item={LanguageItem} grid />
        {!own && <ReportButton type="profile" id={profile.id} />}
      </div>
    </>
  );
};

export const ProfileViewPage = () => {
  const { id } = useParams();
  const { user, role } = useAuth();
  const own = id === user.id;
  const query = useQuery({
    queryKey: ["profile", id, "full"],
    queryFn: () => fetchFullProfile(id),
    enabled: isId(id),
  });
  const visible = !!query.data?.profile;

  // La base ne compte qu'une vue par visiteur et par jour.
  useEffect(() => {
    if (visible && !own) recordProfileView(id).catch(console.error);
  }, [visible, own, id]);

  return (
    <PublicLayout>
      {visible ? (
        <ProfileContent data={query.data} own={own} canOpenCv={own || canAccessAdmin(role)} />
      ) : isId(id) && query.isPending ? (
        <div role="status" className="page-width section">
          <span className="sr-only">Chargement…</span>
          <div className="h-72 animate-pulse rounded-lg bg-muted" />
        </div>
      ) : query.isError ? (
        <div role="alert" className="empty-state">
          <p className="mb-4">Ce profil n’a pas pu être chargé.</p>
          <Button onClick={() => void query.refetch()}>Réessayer</Button>
        </div>
      ) : (
        <div className="empty-state">
          <h1 className="text-2xl font-bold">Ce profil n’est pas disponible.</h1>
          <p className="mt-3">Il n’existe pas ou son propriétaire l’a masqué.</p>
        </div>
      )}
    </PublicLayout>
  );
};
export default ProfileViewPage;
