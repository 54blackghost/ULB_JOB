import { useEffect } from "react";
import { ArrowUpRight, FileText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { safeExternalUrl, useData } from "@/features/jobs/store";

import { PublicLayout } from "./public-layout";

export function CvPage() {
  const { data, ready } = useData();
  const url = safeExternalUrl(data.settings.cvUrl);

  useEffect(() => {
    if (ready && url) window.location.replace(url);
  }, [url, ready]);

  return (
    <PublicLayout>
      <div className="empty-state">
        <FileText size={40} className="mx-auto text-secondary mb-5" />
        <h1 className="font-extrabold text-3xl">Ton CV est ton premier ambassadeur.</h1>
        <p className="mt-4">
          {url
            ? "Tu vas rejoindre le service de création de CV."
            : "Le service de création de CV n’est pas encore configuré."}
        </p>
        {url && (
          <Button asChild className="mt-6">
            <a href={url} rel="noopener noreferrer">
              Créer mon CV
              <ArrowUpRight />
            </a>
          </Button>
        )}
      </div>
    </PublicLayout>
  );
}
