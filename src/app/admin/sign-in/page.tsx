import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/admin/auth-card";
import { SignInForm } from "@/components/admin/sign-in-form";
import { adminEnabled, getAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/admin/sign-in">) {
  if (await getAdmin()) redirect("/admin");
  const { link } = await searchParams;

  return (
    <AuthCard title="Sign in to the admin">
      {link === "expired" && (
        <p role="alert" className="mt-3 rounded-md border border-ws-danger/40 bg-ws-danger-bg px-3 py-2 text-sm text-ws-danger">
          That sign-in link has been used or has expired. Ask for a new one.
        </p>
      )}
      {adminEnabled() ? (
        <SignInForm />
      ) : (
        <p className="mt-2 text-sm text-ws-muted">The admin needs the database. Set DATABASE_URL in Vercel and redeploy.</p>
      )}
    </AuthCard>
  );
}
