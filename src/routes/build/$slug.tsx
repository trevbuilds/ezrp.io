import { createFileRoute } from "@tanstack/react-router";

import { moved } from "@/lib/moved";

export const Route = createFileRoute("/build/$slug")({ beforeLoad: moved("/app/build/$slug") });
