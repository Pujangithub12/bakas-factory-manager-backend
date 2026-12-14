// Who may approve or reject a purchase request. The Owner always may. The Owner ticks anyone else, from any role.
// Until the Owner has saved a list, the old rule stands: the Owner and Managers (and above) approve.
// The same rules are shown on the laptop (web/src/lib/approvers.ts). The server enforces them.
import { isAdmin } from "./roles";

/** Setting key the Owner saves: a list of person ids. */
export const PR_APPROVERS_KEY = "pr_approvers";

export function mayApprove(list: unknown, personId: string, roles: string[]): boolean {
  if (roles.includes("Owner")) return true;
  if (Array.isArray(list)) return list.includes(personId);
  return isAdmin(roles);
}

/** Checks the list the Owner saves. Returns why it is refused, or null. */
export function approversError(v: unknown): string | null {
  if (!Array.isArray(v) || v.length > 2000) return "Bad approvers list";
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return v.every((x) => typeof x === "string" && uuid.test(x)) ? null : "Bad approvers list";
}