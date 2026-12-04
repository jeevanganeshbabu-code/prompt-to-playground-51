/** Head tags for signed-in pages: app-specific title and description, kept out of search results. */
export function appHead(page: string, description: string) {
  const title = `${page} – LEXFORGE`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  };
}
