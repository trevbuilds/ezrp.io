import { createFileRoute } from "@tanstack/react-router";

import { moved } from "@/lib/moved";

export const Route = createFileRoute("/respond")({ beforeLoad: moved("/app/respond") });
