import { initials } from "../jobs/store";

export const CompanyLogo = ({ company, className = "" }) => (
  <span className={`company-avatar shrink-0 overflow-hidden ${className}`}>
    {company.logo_url ? <img src={company.logo_url} alt="" /> : initials(company.name)}
  </span>
);
