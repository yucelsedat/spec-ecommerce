"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import type { CategoryDetailDTO } from "@/services/category.service";

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

interface FieldErrors {
  name?: string[];
  slug?: string[];
  description?: string[];
}

interface CategoryFormProps {
  category?: CategoryDetailDTO;
}

export function CategoryForm({ category }: CategoryFormProps) {
  const router = useRouter();
  const isEdit = !!category;

  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(isEdit);

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!slugManuallyEdited) {
      setSlug(generateSlug(name));
    }
  }, [name, slugManuallyEdited]);

  function handleSlugChange(value: string) {
    setSlugManuallyEdited(true);
    setSlug(value);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setIsSubmitting(true);

    const body = {
      name,
      slug: slug || undefined,
      description: description || undefined,
    };

    const url = isEdit
      ? `/api/admin/categories/${category.id}`
      : "/api/admin/categories";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data: unknown = await res.json();

      if (!res.ok) {
        const errorData = data as {
          errors?: { fieldErrors?: FieldErrors };
          error?: string;
        };
        if (errorData.errors?.fieldErrors) {
          setFieldErrors(errorData.errors.fieldErrors);
        } else {
          setFormError(
            errorData.error ?? "An error occurred. Please try again."
          );
        }
        return;
      }

      router.push("/admin/categories");
      router.refresh();
    } catch {
      setFormError("Network error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {formError && (
        <div
          className="rounded-md bg-error-50 p-4 text-sm text-error-700"
          role="alert"
        >
          {formError}
        </div>
      )}

      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-neutral-700"
        >
          Name
        </label>
        <div className="mt-1">
          <Input
            id="name"
            name="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Electronics"
            error={fieldErrors.name?.[0]}
            required
            maxLength={100}
          />
          <ErrorMessage message={fieldErrors.name?.[0]} />
        </div>
      </div>

      <div>
        <label
          htmlFor="slug"
          className="block text-sm font-medium text-neutral-700"
        >
          Slug{" "}
          <span className="text-xs text-gray-400">(auto-generated from name)</span>
        </label>
        <div className="mt-1">
          <Input
            id="slug"
            name="slug"
            type="text"
            value={slug}
            onChange={(e) => handleSlugChange(e.target.value)}
            placeholder="e.g. electronics"
            error={fieldErrors.slug?.[0]}
            maxLength={120}
          />
          <ErrorMessage message={fieldErrors.slug?.[0]} />
        </div>
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-neutral-700"
        >
          Description{" "}
          <span className="text-xs text-gray-400">(optional)</span>
        </label>
        <div className="mt-1">
          <textarea
            id="description"
            name="description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of this category…"
            maxLength={500}
            className={`block w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500 ${
              fieldErrors.description
                ? "border-error-500 focus:ring-error-500"
                : "border-neutral-300"
            }`}
          />
          <ErrorMessage message={fieldErrors.description?.[0]} />
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push("/admin/categories")}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {isEdit ? "Save Changes" : "Create Category"}
        </Button>
      </div>
    </form>
  );
}
