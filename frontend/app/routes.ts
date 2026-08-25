import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  layout("components/layout/AppLayout.tsx", [
    route("dashboard", "routes/dashboard.tsx"),
    route("map", "routes/map.tsx"),

    route("inventory", "routes/inventory.tsx"),
    route("incidents", "routes/incidents.tsx"),
  ]),
] satisfies RouteConfig;
