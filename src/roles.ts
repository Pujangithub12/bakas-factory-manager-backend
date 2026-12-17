// The roles, and who may give, take away or manage them.
//
//   Owner       super admin. There is one; the role cannot be given or taken away from the app.
//   Manager     admin. Only the Owner can make someone a Manager.
//   Accountant  finance: sees rupees like the Owner, enters and corrects bills and payments, orders with amounts.
//               Only the Owner gives the role, and only the Owner manages an accountant's PIN.
//   Engineer    runs the shift. Made by the Owner or a Manager.
//   Supervisor  the same as Engineer in every way, under its own name (sameAs below).
//   Operator, Driver, Security, Fitter, Store, Weighbridge  work roles; the Owner, a Manager or an Engineer can give them.
//   Helper      a labourer registered at the gate. Has no screens and no sign-in; can crew a machine.
//
// A person can hold several roles. Nobody is deleted: "removing" a user marks them inactive.

export const ROLES = ["Owner", "Manager", "Accountant", "Engineer", "Supervisor", "Operator", "Driver", "Security", "Fitter", "Store", "Weighbridge", "Helper"] as const;
export type Role = (typeof ROLES)[number];

export const isRole = (r: unknown): r is Role => typeof r === "string" && (ROLES as readonly string[]).includes(r);

/** Roles that work exactly like another: a Supervisor may do everything an Engineer may. */
export const SAME_AS: Record<string, string> = { Supervisor: "Engineer" };
/** The roles with those they stand for added, so every check written for Engineer also lets a Supervisor through. */
export const withSameAs = (roles: string[]) => [...new Set([...roles, ...roles.flatMap((r) => (SAME_AS[r] ? [SAME_AS[r]] : []))])];

/** Owner 3, Manager 2, Engineer or Supervisor 1, anyone else 0. */
export const rank = (roles: string[]) => (roles.includes("Owner") ? 3 : roles.includes("Manager") ? 2 : roles.includes("Engineer") || roles.includes("Supervisor") ? 1 : 0);

export const isAdmin = (roles: string[]) => rank(roles) >= 2;

/** Why this person may not give or take away this role, or null if they may. */
export function roleChangeError(actorRoles: string[], role: string): string | null {
  if (!isRole(role)) return `Unknown role "${role}"`;
  if (role === "Owner") return "The Owner role cannot be given or taken away";
  if (role === "Manager" && rank(actorRoles) < 3) return "Only the Owner can give or remove admin access";
  if (role === "Accountant" && rank(actorRoles) < 3) return "Only the Owner can give or remove the accountant role";
  if ((role === "Engineer" || role === "Supervisor") && rank(actorRoles) < 2) return `Only the Owner or an admin can make someone ${role === "Engineer" ? "an engineer" : "a supervisor"}`;
  return null;
}

/** May the actor manage (set the PIN of, remove) this person? Only someone who outranks them, or the Owner, or themselves. */
export function canManage(actorId: string, actorRoles: string[], targetId: string, targetRoles: string[]): boolean {
  if (actorId === targetId) return true;
  const a = rank(actorRoles);
  // An accountant sees the money, so only the Owner may reset their PIN or remove them.
  if (targetRoles.includes("Accountant") && a < 3) return false;
  return a === 3 || a > rank(targetRoles);
}
