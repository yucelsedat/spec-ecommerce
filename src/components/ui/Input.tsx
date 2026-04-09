import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ error, className = "", ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={`block w-full rounded-lg border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500 ${
          error
            ? "border-error-500 focus:ring-error-500"
            : "border-neutral-300"
        } ${className}`}
        aria-invalid={!!error}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";
