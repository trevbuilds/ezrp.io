import { createFileRoute } from "@tanstack/react-router";

import { moved } from "@/lib/moved";

export const Route = createFileRoute("/changes")({ beforeLoad: moved("/app/changes") });
