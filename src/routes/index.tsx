import { createRoute } from "@tanstack/react-router";
import { AtlasApp } from "@/components/atlas-app";
import { Route as rootRoute } from "./__root";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: AtlasApp,
});
