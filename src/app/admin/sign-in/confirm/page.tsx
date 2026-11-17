import type { Metadata } from "next";
import { confirmSignIn } from "@/app/admin/actions";
import { WovenBand } from "@/components/pattern";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sign in", referrer: "no-referrer" };

/**
 * The page a sign-in link opens. Signing in takes a button press, not just the visit, because
 * some email services open links to scan them, which would otherwise use the link up.
 */
export default async function ConfirmPage({ searchParams }: PageProps<"/admin/sign-in/confirm">) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";

  return (
    <main id="main" className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-teal/15 bg-paper shadow-[0_3px_0_0_var(--teal)]">
        <WovenBand size={12} />
        <form action={confirmSignIn} className="p-7 sm:p-8">
          <h1 className="font-display text-[2rem] leading-tight font-bold text-teal">Sign in to the admin</h1>
          <p className="mt-2 text-base text-ink-muted">Press the button to finish signing in on this device.</p>
          <input type="hidden" name="token" value={value} />
          <Button variant="highlight" className="mt-6 w-full">Sign in</Button>
        </form>
      </div>
    </main>
  );
}
