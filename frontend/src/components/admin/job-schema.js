import { z } from "zod";
import {} from "lucide-react";
import { safeExternalUrl } from "../../features/jobs/store";

const urlSchema = z
  .string()
  .trim()
  .refine((v) => !v || !!safeExternalUrl(v), "Indiquez une adresse http ou https valide.");
export const jobSchema = z
  .object({
    title: z.string().trim().min(3, "Le titre doit contenir au moins 3 caractères."),
    companyName: z.string().trim().min(2, "Renseignez l’entreprise."),
    companyLogo: urlSchema,
    category: z.string().min(1, "Choisissez une catégorie."),
    shortDescription: z.string().trim().min(10, "Ajoutez au moins 10 caractères."),
    description: z.string().trim().min(20, "Ajoutez au moins 20 caractères."),
    country: z.string().min(1, "Choisissez un pays."),
    city: z.string().trim().min(2, "Renseignez la ville."),
    address: z.string(),
    locationType: z.string(),
    contractType: z.string(),
    experienceLevel: z.string(),
    salaryMin: z
      .string()
      .refine(
        (v) => !v || (Number.isFinite(Number(v)) && Number(v) >= 0),
        "Le salaire doit être positif.",
      ),
    salaryMax: z
      .string()
      .refine(
        (v) => !v || (Number.isFinite(Number(v)) && Number(v) >= 0),
        "Le salaire doit être positif.",
      ),
    currency: z.string().min(1),
    applicationUrl: urlSchema,
    contactEmail: z
      .string()
      .refine((v) => !v || z.string().email().safeParse(v).success, "Email invalide."),
    deadline: z.string(),
    publishedAt: z.string().min(1, "Renseignez la date."),
    responsibilities: z.string(),
    requirements: z.string(),
    benefits: z.string(),
    isFeatured: z.boolean(),
    isUrgent: z.boolean(),
  })
  .refine((v) => !v.salaryMax || !v.salaryMin || Number(v.salaryMax) >= Number(v.salaryMin), {
    message: "Le maximum doit être supérieur ou égal au minimum.",
    path: ["salaryMax"],
  });
export const emptyForm = {
  title: "",
  companyName: "",
  companyLogo: "",
  category: "Emploi",
  shortDescription: "",
  description: "",
  country: "Cameroun",
  city: "",
  address: "",
  locationType: "Sur site",
  contractType: "CDI",
  experienceLevel: "Débutant / 0 à 2 ans",
  salaryMin: "",
  salaryMax: "",
  currency: "XAF",
  applicationUrl: "",
  contactEmail: "",
  deadline: "",
  publishedAt: new Date().toISOString().slice(0, 10),
  responsibilities: "",
  requirements: "",
  benefits: "",
  isFeatured: false,
  isUrgent: false,
};
