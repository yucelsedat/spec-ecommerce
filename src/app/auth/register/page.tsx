"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

interface FieldErrors {
  email?: string[];
  password?: string[];
}

export default function RegisterPage() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const body = {
      email: formData.get("email") as string,
      password: formData.get("password") as string,
    };

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data: unknown = await res.json();

      if (!res.ok) {
        const errData = data as { errors?: { fieldErrors?: FieldErrors }; error?: string };
        if (errData.errors?.fieldErrors) {
          setFieldErrors(errData.errors.fieldErrors);
        } else {
          setFormError(errData.error ?? "Registration failed. Please try again.");
        }
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setFormError("Network error. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-6 text-2xl font-bold text-neutral-900">Create an account</h1>

      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {formError && (
            <div className="rounded-md bg-error-50 p-4 text-sm text-error-700" role="alert">
              {formError}
            </div>
          )}

          <div>
            <Label htmlFor="email" required>
              Email address
            </Label>
            <div className="mt-1">
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                error={fieldErrors.email?.[0]}
              />
              <ErrorMessage message={fieldErrors.email?.[0]} />
            </div>
          </div>

          <div>
            <Label htmlFor="password" required>
              Password
            </Label>
            <div className="mt-1">
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="At least 8 characters"
                error={fieldErrors.password?.[0]}
              />
              <ErrorMessage message={fieldErrors.password?.[0]} />
            </div>
          </div>

          <Button type="submit" isLoading={isSubmitting} className="w-full">
            Create account
          </Button>
        </form>
      </div>

      <p className="mt-4 text-center text-sm text-neutral-600">
        Already have an account?{" "}
        <Link href="/auth/login" className="font-medium text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
