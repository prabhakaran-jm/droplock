type BadgeVariant = "success" | "warning" | "error" | "neutral" | "live";

const variants: Record<BadgeVariant, string> = {
  success: "bg-success-muted text-success ring-success/25",
  warning: "bg-warning-muted text-warning ring-warning/25",
  error: "bg-destructive-muted text-destructive ring-destructive/25",
  neutral: "bg-muted text-muted-foreground ring-border-strong",
  live: "bg-accent-muted text-accent ring-accent/25",
};

export function Badge({
  children,
  variant = "neutral",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${variants[variant]}`}
    >
      {variant === "live" && (
        <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse-dot" />
      )}
      {children}
    </span>
  );
}
