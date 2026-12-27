import { createFileRoute } from "@tanstack/react-router";

import { Homepage } from "@/components/home/Homepage";

/**
 * The public homepage, the same for everyone. Members get to their projects
 * with "Open the app" in the header, which goes to /home.
 */
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Easy Resource Planning: know your own scope before anyone sells you one" },
      {
        name: "description",
        content:
          "Know your own scope before anyone sells you one. Drop in your workshop notes and get current-state maps that cite your own files, then scope, plan, deliver and prove the benefit.",
      },
      {
        property: "og:title",
        content: "Easy Resource Planning: know your own scope before anyone sells you one",
      },
      {
        property: "og:description",
        content:
          "Know your own scope before anyone sells you one. Drop in your workshop notes and get current-state maps that cite your own files, then scope, plan, deliver and prove the benefit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Homepage,
});
