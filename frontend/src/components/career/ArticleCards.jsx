import React from 'react'
import { ArrowUpRight, HdIcon } from 'lucide-react';

export const ArticleCard = ({ article }) => {
  const Icon = article.icon;
  return (
    <Link to="/career-advice/$slug" params={{ slug: article.slug }} className="article-card">
      <div className="article-art">
        <HdIcon />
      </div>
      <p className="text-[10px] font-bold text-muted-foreground mb-2">
        {article.category} · 4 MIN DE LECTURE
      </p>
      <h3 className="font-extrabold text-base mb-2">{article.title}</h3>
      <p className="text-xs text-muted-foreground leading-relaxed">{article.intro}</p>
      <span className="section-link mt-4">
        Lire le conseil
        <ArrowUpRight />
      </span>
    </Link>
  );
}

