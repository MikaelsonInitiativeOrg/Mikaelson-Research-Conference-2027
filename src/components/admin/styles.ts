/** Admin workspace styles. Kept in a plain module so server and client components can share them. */

export const control =
  "h-9 w-full min-w-0 rounded-md border border-ws-line-strong bg-ws-bg px-3 text-[15px] text-ws-text shadow-[0_1px_0_rgb(0_0_0/0.03)] " +
  "placeholder:text-ws-muted/80 hover:border-ws-line-strong focus:border-ws-accent focus:outline-none focus:ring-2 focus:ring-ws-accent/15 sm:text-sm";

const base =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap " +
  "transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] " +
  "active:scale-[0.98] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50";

const variants = {
  primary: "bg-ws-accent text-ws-on-accent hover:bg-ws-accent-hover",
  secondary: "border border-ws-line bg-ws-panel text-ws-text shadow-[0_1px_0_rgb(0_0_0/0.03)] hover:bg-ws-subtle",
  danger: "border border-ws-line bg-ws-panel text-ws-danger shadow-[0_1px_0_rgb(0_0_0/0.03)] hover:border-ws-danger/50 hover:bg-ws-danger-bg",
  ghost: "text-ws-muted hover:bg-ws-subtle hover:text-ws-text",
};

export const btn = (variant: keyof typeof variants = "secondary", extra = "") => `${base} ${variants[variant]} ${extra}`;
