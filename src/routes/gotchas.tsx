import { createFileRoute } from "@tanstack/react-router";

import { moved } from "@/lib/moved";

export const Route = createFileRoute("/gotchas")({ beforeLoad: moved("/app/gotchas") });
