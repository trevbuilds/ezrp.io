import { createFileRoute, redirect } from "@tanstack/react-router";

/** The first version of the importer lived here; links to it now land on /map. */
export const Route = createFileRoute("/import")({
  beforeLoad: () => {
    throw redirect({ to: "/app/map" });
  },
});
