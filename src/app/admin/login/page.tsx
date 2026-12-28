import { AdminLoginForm } from "@/components/admin/admin-login-form";
import {
  isSupabaseConfigured,
  isUsingDefaultDevPassword,
  LOCAL_DEV_ADMIN_EMAIL,
  LOCAL_DEV_ADMIN_PASSWORD,
} from "@/lib/local-admin-auth";

export default function AdminLoginPage() {
  const supabaseEnabled = isSupabaseConfigured();
  const showDevHint = !supabaseEnabled && isUsingDefaultDevPassword();

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-10 sm:px-6 sm:py-16">
      <AdminLoginForm
        supabaseEnabled={supabaseEnabled}
        devHint={
          showDevHint
            ? {
                email: LOCAL_DEV_ADMIN_EMAIL,
                password: LOCAL_DEV_ADMIN_PASSWORD,
              }
            : null
        }
      />
    </main>
  );
}
