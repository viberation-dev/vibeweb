import { AdminNav } from "@/components/features/admin/AdminNav";
import { staffLabel } from "@/lib/app-role";
import { createClient } from "@/lib/integrations/supabase/server";
import { getCurrentProfile } from "@/lib/queries/profiles";

/**
 * Shared chrome for the staff area. Not a gate: every page still calls
 * requireStaff(). The nav renders only for staff, so a member who hits a
 * 404 here learns nothing about the editors behind it.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile(await createClient()).catch(() => null);
  const label = staffLabel(profile?.app_role);

  return (
    <>
      {label && <AdminNav roleLabel={label} />}
      {children}
    </>
  );
}
