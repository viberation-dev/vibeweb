import { AdminNav } from "@/components/features/admin/AdminNav";
import { isSuperAdmin } from "@/lib/app-role";
import { createClient } from "@/lib/integrations/supabase/server";
import { getCurrentProfile } from "@/lib/queries/profiles";

/**
 * Shared chrome for the staff area. Not a gate: every page still calls
 * requireStaff(). The nav renders only for super admins, so a member who hits a
 * 404 here learns nothing about the editors behind it.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile(await createClient()).catch(() => null);

  return (
    <>
      {isSuperAdmin(profile?.app_role) && <AdminNav roleLabel="Super Admin" />}
      {children}
    </>
  );
}
