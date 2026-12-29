import { createFileRoute } from "@tanstack/react-router";

import { moved } from "@/lib/moved";

export const Route = createFileRoute("/profile")({ beforeLoad: moved("/app/profile") });
