// Who may correct or delete a person's details from the Security page. The Owner always may, and gives others access.
// The same rules are shown on the laptop (web/src/lib/people.ts). This only adds rights: what a Manager or a
// Supervisor could already do elsewhere stays as it was.
import { rank } from "./roles";

/** Setting key the Owner saves: { person id: { edit: true, delete: false } }. */
export const PEOPLE_ACCESS_KEY = "people_access";
/** The columns "edit" covers. Changing `active` alone is "delete": the person leaves the lists, their records stay. */
export const PERSON_DETAILS = ["full_name", "mobile", "address", "id_no"];

export type PeopleGrant = { edit: boolean; delete: boolean };

export function grantFrom(list: unknown, personId: string, roles: string[]): PeopleGrant {
  if (roles.includes("Owner")) return { edit: true, delete: true };
  const v = list && typeof list === "object" && !Array.isArray(list) ? (list as Record<string, Partial<PeopleGrant>>)[personId] : undefined;
  return { edit: v?.edit === true, delete: v?.delete === true };
}

/** Someone given access may change workers and people below them, never the Owner or someone at or above their own level. */
export function mayTouch(actorId: string, actorRoles: string[], targetId: string, targetRoles: string[]) {
  if (actorRoles.includes("Owner") || actorId === targetId) return true;
  return !targetRoles.includes("Owner") && !targetRoles.includes("Accountant") && (rank(targetRoles) === 0 || rank(actorRoles) > rank(targetRoles));
}

/** Checks the list the Owner saves. Returns why it is refused, or null. */
export function peopleAccessError(v: unknown): string | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return "Bad access list";
  const entries = Object.entries(v as Record<string, unknown>);
  if (entries.length > 2000) return "Bad access list";
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  for (const [k, x] of entries) {
    const g = x as Record<string, unknown> | null;
    if (!uuid.test(k) || !g || typeof g !== "object" || Object.keys(g).some((n) => n !== "edit" && n !== "delete") || Object.values(g).some((b) => typeof b !== "boolean")) return "Bad access list";
  }
  return null;
}
