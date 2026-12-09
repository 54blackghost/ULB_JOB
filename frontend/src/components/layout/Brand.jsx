import { Link } from "react-router-dom";
import { BriefcaseBusiness } from "lucide-react";


export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="ULB JOB — Accueil">
      <span className="brand-mark">
        <BriefcaseBusiness size={23} strokeWidth={2.1} />
      </span>
      <span>
        ULB <em>JOB</em>
        <span className="sr-only">, opportunités africaines</span>
      </span>
    </Link>
  );
}