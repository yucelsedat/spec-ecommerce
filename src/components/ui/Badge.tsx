interface BadgeProps {
  label: string;
  variant: "success" | "error" | "neutral" | "warning";
}

const variants = {
  success: "bg-success-100 text-success-700",
  error: "bg-error-100 text-error-700",
  neutral: "bg-neutral-100 text-neutral-700",
  warning: "bg-warning-100 text-warning-700",
};

export function Badge({ label, variant }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${variants[variant]}`}
    >
      {label}
    </span>
  );
}
