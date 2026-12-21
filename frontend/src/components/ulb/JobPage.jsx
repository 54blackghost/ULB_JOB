import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";

import { Button } from "../../components/ui/button";
import { contracts, countries } from "../../features/jobs/store";
import { useDebounced } from "../../hooks/use-debounced";
import { useCategories, usePublicJobs } from "../../services/jobs";

import { Filter } from "../../components/jobs/Filter";
import { LockedJobs } from "../../features/billing/LockedJobs";
import { JobCard } from "../../components/jobs/JobCard";
import { PublicLayout } from "../../components/layout/PublicLayout";

export const JobPage = ({
  category = "",
  remote = false,
  search = {},
}) => {
  const categories = useCategories();
  const [filters, setFilters] = useState({
    query: search.q || "",
    country: search.country || "",
    city: search.city || "",
    category: category || search.category || "",
    remote,
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    setFilters({
      query: search.q || "",
      country: search.country || "",
      city: search.city || "",
      category: category || search.category || "",
      remote,
    });
    setPage(1);
  }, [search.q, search.country, search.city, search.category, category, remote]);

  const perPage = 6;
  // Attend la fin de la frappe avant d'interroger la base.
  const applied = useDebounced(filters);
  const results = usePublicJobs(applied, page, perPage);
  const { jobs = [], count = 0 } = results.data ?? {};
  const maxPage = Math.max(1, Math.ceil(count / perPage));
  const change = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  return (
    <PublicLayout>
      <section className="page-title">
        <div className="page-width">
          <div className="eyebrow text-muted-foreground mb-3">TON PROCHAIN DÉFI COMMENCE ICI</div>
          <h1>
            {remote
              ? "Les opportunités en télétravail"
              : category === "Stage"
                ? "Les stages pour prendre ton envol"
                : category === "Freelance"
                  ? "Les missions freelance"
                  : "Trouve ta prochaine opportunité"}
          </h1>
          <p>Des perspectives professionnelles au Cameroun et partout en Afrique.</p>
          <div className="search-bar w-full">
            <div className="search-field">
              <Search />
              <input
                aria-label="Rechercher les offres"
                value={filters.query || ""}
                onChange={(e) => change("query", e.target.value)}
                placeholder="Poste, entreprise ou compétence…"
              />
            </div>
          </div>
        </div>
      </section>
      <div className="page-width search-layout">
        <aside>
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-bold text-sm flex gap-2">
              <SlidersHorizontal size={17} />
              Filtres
            </h2>
            <Button
              variant="link"
              className="text-xs p-0 h-auto"
              onClick={() => {
                setFilters({ category, remote });
                setPage(1);
              }}
            >
              Réinitialiser
            </Button>
          </div>
          <div className="filters-panel">
            <Filter
              label="Pays"
              value={filters.country || ""}
              options={countries}
              onChange={(v) => change("country", v)}
              empty="Tous les pays"
            />
            <div className="filter-group">
              <label htmlFor="city-filter">Ville</label>
              <input
                id="city-filter"
                className="field"
                placeholder="Toutes les villes"
                value={filters.city || ""}
                onChange={(e) => change("city", e.target.value)}
              />
            </div>
            <Filter
              label="Catégorie"
              value={filters.category || ""}
              options={(categories.data ?? []).map((c) => c.name)}
              onChange={(v) => change("category", v)}
              empty="Toutes les catégories"
            />
            <Filter
              label="Type de contrat"
              value={filters.contract || ""}
              options={contracts}
              onChange={(v) => change("contract", v)}
              empty="Tous les contrats"
            />
            <div className="filter-group">
              <label htmlFor="date-filter">Date de publication</label>
              <select
                id="date-filter"
                className="field"
                value={filters.days || ""}
                onChange={(e) => change("days", e.target.value)}
              >
                <option value="">Toutes les dates</option>
                <option value="1">Dernières 24 heures</option>
                <option value="7">7 derniers jours</option>
                <option value="30">30 derniers jours</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs self-start pt-2">
              <input
                type="checkbox"
                checked={!!filters.remote}
                onChange={(e) => change("remote", e.target.checked)}
                className="accent-primary h-4 w-4"
              />
              Télétravail uniquement
            </label>
          </div>
        </aside>
        <section>
          <div className="flex justify-between items-center gap-3 mb-5">
            <h2 className="text-sm font-bold">
              {results.isSuccess && `${count} opportunité${count > 1 ? "s" : ""}`}
            </h2>
            <select
              className="field max-w-44 text-xs"
              aria-label="Trier les offres"
              value={filters.sort || "date"}
              onChange={(e) => change("sort", e.target.value)}
            >
              <option value="date">Les plus récentes</option>
              <option value="relevance">Pertinence</option>
            </select>
          </div>
          {results.isError ? (
            <div role="alert" className="empty-state">
              <p>Les offres n’ont pas pu être chargées.</p>
              <Button variant="outline" className="mt-4" onClick={() => void results.refetch()}>
                Réessayer
              </Button>
            </div>
          ) : results.isPending ? (
            <div className="results-grid">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-64 rounded-md bg-muted animate-pulse" />
              ))}
            </div>
          ) : jobs.length ? (
            <>
              <div className="results-grid">
                {jobs.map((j) => (
                  <JobCard key={j.id} job={j} />
                ))}
              </div>
              <div className="flex justify-center items-center gap-3 mt-8">
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Page précédente"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft />
                </Button>
                <span className="text-xs">
                  Page {page} sur {maxPage}
                </span>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Page suivante"
                  disabled={page === maxPage}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight />
                </Button>
              </div>
            </>
          ) : (
            <div className="empty-state">
              <Search className="mx-auto mb-4" size={32} />
              <h3 className="font-bold text-foreground mb-2">Aucune opportunité pour le moment</h3>
              <p className="text-sm">Essaie une autre compétence ou élargis tes filtres.</p>
              <Button variant="outline" className="mt-5" onClick={() => {
                  setFilters({ category, remote });
                  setPage(1);
                }}>
                Effacer les filtres
              </Button>
            </div>
          )}
          <LockedJobs filters={applied} />
        </section>
      </div>
    </PublicLayout>
  );
}

export default JobPage;
