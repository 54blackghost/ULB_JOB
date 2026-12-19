import { Button } from "../ui/button";

export const Pager = ({ page, setPage, hasMore }) =>
  page > 1 || hasMore ? (
    <div className="mt-5 flex items-center gap-3">
      <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
        Précédent
      </Button>
      <span className="text-xs">Page {page}</span>
      <Button variant="outline" disabled={!hasMore} onClick={() => setPage(page + 1)}>
        Suivant
      </Button>
    </div>
  ) : null;
