import { Facebook, Instagram, Linkedin, Twitter } from "lucide-react";


const icons = { facebook: Facebook, linkedin: Linkedin, instagram: Instagram, x: Twitter };
const names = { facebook: "Facebook", linkedin: "LinkedIn", instagram: "Instagram", x: "X" };
export const SOCIAL_LINKS = {
  facebook: "",
  linkedin: "",
  instagram: "",
  x: "",
};

export function SocialLinks({ light = false }) {
  const entries = Object.keys(SOCIAL_LINKS).filter((k) => SOCIAL_LINKS[k]);
  if (entries.length === 0) return null;
  return (
    <ul className="flex gap-3">
      {entries.map((k) => {
        const Icon = icons[k];
        return (
          <li key={k}>
            <a href={SOCIAL_LINKS[k]} target="_blank" rel="noopener noreferrer" aria-label={`ULB JOB sur ${names[k]}`}
              className={`grid size-10 place-items-center rounded-full transition-colors ${light ? "bg-navy-foreground/10 text-navy-foreground hover:bg-primary hover:text-primary-foreground" : "bg-card text-navy shadow-soft hover:bg-primary"}`}>
              <Icon className="size-4" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}