import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Conference admin" },
  robots: { index: false, follow: false },
};

/** The admin is a workspace in deep teal with Inter only, none of the public site's decoration. */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="flex min-h-screen flex-col bg-ws-bg font-body text-ws-text antialiased [color-scheme:dark]">{children}</div>;
}
