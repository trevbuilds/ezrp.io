import { createFileRoute } from "@tanstack/react-router";

import { moved } from "@/lib/moved";

export const Route = createFileRoute("/build/template/$slug")({
  beforeLoad: moved("/app/build/template/$slug"),
});
