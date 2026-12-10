import hero from "@/assets/workplace.asset.json";

export const heroUrl = hero.url;

export const pageHead = (title: string, description: string, image?: string) => ({
  meta: [
    { title: `${title} | ULB JOB` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | ULB JOB` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    ...(image
      ? [
          { property: "og:image", content: image },
          { name: "twitter:image", content: image },
        ]
      : []),
  ],
});
