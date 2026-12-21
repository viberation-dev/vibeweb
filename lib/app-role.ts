import type { Enums } from "@/types/supabase";

export type AppRole = Enums<"app_role">;

/**
 * The staff gate, in one place (VIB-53).
 *
 * `app_role` is the staff axis — member | admin | super_admin — and is a
 * different thing from `role_level`, which is the audience tier a reader
 * picks for themselves. Nothing here should ever consult the other one.
 *
 * This mirrors migration 02's `is_staff()`, which is what actually protects
 * the data: every staff-write RLS policy calls it. Duplicating the rule in
 * TypeScript buys a 404 instead of an empty page, not security. Keep the two
 * lists identical — if a role is ever added to the enum, both change.
 */
const STAFF_ROLES: readonly AppRole[] = ["admin", "super_admin"];

/** True for staff. Null/undefined — signed out, or no profile — is not staff. */
export function isStaff(role: AppRole | null | undefined): boolean {
  return role != null && STAFF_ROLES.includes(role);
}

/**
 * Who sees roadmap signposts — Setups, Paths, the Later group (VIB-151).
 * A display rule, not a data gate: those items link nowhere.
 */
export function isSuperAdmin(role: AppRole | null | undefined): boolean {
  return role === "super_admin";
}

/** How the header badge names a staff role. Null for members. */
export function staffLabel(role: AppRole | null | undefined): string | null {
  if (role === "super_admin") return "Super Admin";
  if (role === "admin") return "Admin";
  return null;
}

/**
 * Where a sign-in lands. Super admins who were not sent somewhere specific
 * start on the staff dashboard rather than the member home; an explicit redirectTo
 * still wins, so deep links keep working.
 */
export function landingPath(role: AppRole | null | undefined, requested: string): string {
  return requested === "/" && isSuperAdmin(role) ? "/admin" : requested;
}
