import type { Metadata } from "next";
import { confirmSignIn } from "@/app/admin/actions";
import { AuthCard } from "@/components/admin/auth-card";
import { btn } from "@/components/admin/styles";

export const metadata: Metadata = { title: "Sign in", referrer: "no-referrer" };

/**
 * The page a sign-in link opens. Signing in takes a button press, not just the visit, because
 * some email services open links to scan them, which would otherwise use the link up.
 */
export default async function ConfirmPage({ searchParams }: PageProps<"/admin/sign-in/confirm">) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";

  return (
    <AuthCard title="Finish signing in">
      <form action={confirmSignIn}>
        <p className="mt-1 text-sm text-ws-muted">Press the button to sign in on this device.</p>
        <input type="hidden" name="token" value={value} />
        <button className={btn("primary", "mt-5 w-full")}>Sign in</button>
      </form>
    </AuthCard>
  );
}
