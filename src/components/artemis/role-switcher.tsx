import { artemis, select, useArtemis, type Role } from "@/lib/artemis-store";

const roles: { value: Role; label: string }[] = [
  { value: "homeowner", label: "Homeowner" },
  { value: "designer", label: "Designer" },
  { value: "sales", label: "Sales" },
  { value: "admin", label: "Admin" },
];

export function RoleSwitcher() {
  const role = useArtemis(select.role);
  return (
    <label className="flex items-center gap-2 font-instrument text-[10px] uppercase tracking-widest text-muted-foreground">
      Role
      <select
        value={role}
        onChange={(e) => artemis.setRole(e.target.value as Role)}
        className="rounded border border-border bg-transparent px-2 py-1 text-[11px] uppercase tracking-widest text-foreground outline-none"
      >
        {roles.map((r) => (
          <option key={r.value} value={r.value} className="bg-background text-foreground">
            {r.label}
          </option>
        ))}
      </select>
    </label>
  );
}
