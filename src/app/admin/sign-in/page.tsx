import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/admin/sign-in-form";
import { WovenBand } from "@/components/pattern";
import { adminEnabled, getAdmin } from "@/lib/admin/auth";
import { CONFERENCE } from "@/lib/content";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/admin/sign-in">) {
  if (await getAdmin()) redirect("/admin");
  const { link } = await searchParams;

  return (
    <main id="main" className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-teal/15 bg-paper shadow-[0_3px_0_0_var(--teal)]">
        <WovenBand size={12} />
        <div className="p-7 sm:p-8">
          <p className="text-sm text-ink-muted">{CONFERENCE.shortName}</p>
          <h1 className="mt-1 font-display text-[2rem] leading-tight font-bold text-teal">Conference admin</h1>
          {link === "expired" && (
            <p role="alert" className="mt-4 rounded-xl bg-[#f6e1de] px-4 py-3 text-[0.95rem] text-[#8c2318]">
              That sign-in link has been used or has expired. Ask for a new one below.
            </p>
          )}
          {adminEnabled() ? (
            <SignInForm />
          ) : (
            <p className="mt-4 text-base text-ink-muted">The admin needs the database. Set DATABASE_URL in Vercel and redeploy.</p>
          )}
        </div>
      </div>
    </main>
  );
}
