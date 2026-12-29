import { createFileRoute } from "@tanstack/react-router";

import { moved } from "@/lib/moved";

export const Route = createFileRoute("/incoming")({ beforeLoad: moved("/app/incoming") });
