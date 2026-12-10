import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft } from "lucide-react";

import { Button } from "../../components/ui/button";

import { ArticleCard } from "../career/ArticleCard";
import { articles } from "../career/articles";
import { PublicLayout } from "../../components/layout/PublicLayout";

export const Career_Page = ({ slug }) => {
  const article = articles.find((a) => a.slug === slug);

  return (
    <PublicLayout>
      <section className="page-title">
        <div className="page-width">
          <div className="eyebrow text-muted-foreground mb-3">CONSEILS CARRIÈRE</div>
          <h1>{article?.title || "Fais grandir tes ambitions."}</h1>
          <p>
            {article?.intro ||
              "Des conseils concrets pour préparer ta prochaine étape professionnelle."}
          </p>
        </div>
      </section>
      {slug ? (
        <article className="page-width section max-w-3xl prose-job">
          {article ? (
            <>
              {article.body.map((p, i) => (
                <div key={p}>
                  <h2>
                    0{i + 1}.{" "}
                    {["Préparer", "Structurer", "Passer à l’action", "Aller plus loin"][i]}
                  </h2>
                  <p>{p}</p>
                </div>
              ))}
              <Button asChild className="mt-8">
                <Link to="/jobs">
                  Explorer les opportunités
                  <ArrowRight />
                </Link>
              </Button>
            </>
          ) : (
            <h2>Conseil introuvable.</h2>
          )}
          <div className="mt-8">
            <Link to="/career-advice" className="section-link">
              <ChevronLeft />
              Tous les conseils
            </Link>
          </div>
        </article>
      ) : (
        <section className="section page-width">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {articles.map((a) => (
              <ArticleCard article={a} key={a.slug} />
            ))}
          </div>
        </section>
      )}
    </PublicLayout>
  );
}
export default Career_Page;