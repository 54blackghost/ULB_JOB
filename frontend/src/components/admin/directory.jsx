import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { deleteCompany, listCompanies, saveCompany } from "../../services/companies";
import { errorMessage } from "../../services/errors";
import { deleteCategory, saveCategory, useCategories } from "../../services/jobs";
import { CollectionSection } from "../../features/profile/CollectionSection";
import { companyFields } from "../../features/recruiter/companyFields";
import { QueryState } from "../layout/Workspace";
import { Button } from "../ui/button";
import { AdminLayout } from "./admin-layout";
import { Pager } from "./pager";

const PAGE_SIZE = 20;
const categoryFields = [
  { name: "name", label: "Nom", required: true, minLength: 2, maxLength: 80 },
  { name: "position", label: "Ordre d’affichage", type: "number", required: true, initial: 0, step: 1 },
];

export const AdminCategories = () => {
  const queryClient = useQueryClient();
  const query = useCategories();
  const then = async (promise) => {
    await promise;
    await queryClient.invalidateQueries({ queryKey: ["public"] });
  };
  return (
    <AdminLayout title="Catégories d’opportunités">
      <QueryState query={query}>
        {(items) => (
          <CollectionSection
            id="categories"
            title="Catégories"
            hint="Elles organisent les offres et les filtres publics."
            empty="Aucune catégorie."
            items={items}
            itemKey="id"
            itemLabel="name"
            fields={categoryFields}
            onSave={(values, item) => then(saveCategory(values, item))}
            onDelete={(item) => then(deleteCategory(item))}
          >
            {(c) => (
              <>
                <strong>{c.name}</strong>
                <p className="mt-1 text-xs text-muted-foreground">{c.count} offre(s) ouverte(s)</p>
              </>
            )}
          </CollectionSection>
        )}
      </QueryState>
    </AdminLayout>
  );
};

export const AdminCompanies = () => {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["companies", "admin", search, page],
    queryFn: () => listCompanies(search, (page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    placeholderData: keepPreviousData,
  });
  const then = async (promise) => {
    await promise;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["companies"] }),
      queryClient.invalidateQueries({ queryKey: ["public"] }),
    ]);
  };
  const toggle = async (company, field) => {
    try {
      await then(saveCompany({ [field]: !company[field] }, company));
      toast.success("Entreprise mise à jour.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <AdminLayout title="Entreprises et organismes">
      <form
        className="mb-6 flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(draft.trim());
          setPage(1);
        }}
      >
        <input
          className="field max-w-sm"
          type="search"
          aria-label="Rechercher une entreprise"
          placeholder="Rechercher une entreprise…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button type="submit" variant="outline" className="h-11">
          Rechercher
        </Button>
      </form>
      <QueryState query={query}>
        {({ rows, count }) => (
          <>
            <CollectionSection
              id="companies"
              title={`${count} entreprise(s)`}
              hint="Une entreprise suspendue et ses offres ne sont plus visibles du public."
              empty="Aucune entreprise."
              items={rows}
              itemKey="id"
              itemLabel="name"
              fields={companyFields}
              onSave={(values, item) => then(saveCompany(values, item))}
              onDelete={(item) => then(deleteCompany(item))}
            >
              {(c) => (
                <>
                  <strong>{c.name}</strong>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[c.city, c.country].filter(Boolean).join(", ")}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => void toggle(c, "is_verified")}>
                      {c.is_verified ? "Retirer la vérification" : "Vérifier"}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => void toggle(c, "is_suspended")}>
                      {c.is_suspended ? "Réactiver" : "Suspendre"}
                    </Button>
                  </div>
                </>
              )}
            </CollectionSection>
            <Pager page={page} setPage={setPage} hasMore={page * PAGE_SIZE < count} />
          </>
        )}
      </QueryState>
    </AdminLayout>
  );
};
