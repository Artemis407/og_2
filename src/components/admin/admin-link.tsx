import { Link } from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";

/**
 * Type-safe bridge between the string paths in `ADMIN_NAV` and the router.
 *
 * Every admin module below `/admin/` is served by the `/admin/$` splat route,
 * so a path like `/admin/crm/leads` becomes `to="/admin/$"` with
 * `params={{ _splat: "crm/leads" }}`. Callers keep using plain strings.
 */
export function AdminLink({
  to,
  children,
  ...rest
}: { to: string; children: ReactNode } & Omit<
  ComponentProps<"a">,
  "href" | "children"
>) {
  if (to === "/admin") {
    return (
      <Link to="/admin" {...rest}>
        {children}
      </Link>
    );
  }

  const splat = to.replace(/^\/admin\/?/, "");
  return (
    <Link to="/admin/$" params={{ _splat: splat }} {...rest}>
      {children}
    </Link>
  );
}
