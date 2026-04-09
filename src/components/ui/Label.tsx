interface LabelProps {
  htmlFor: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}

export function Label({ htmlFor, children, required = false, className = "" }: LabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={`block text-sm font-medium text-neutral-700 ${className}`}
    >
      {children}
      {required && (
        <span className="ml-0.5 text-error-500" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}
