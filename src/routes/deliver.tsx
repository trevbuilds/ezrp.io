import { createFileRoute } from "@tanstack/react-router";

import { moved } from "@/lib/moved";

export const Route = createFileRoute("/deliver")({ beforeLoad: moved("/app/deliver") });
