import { z } from "zod";

export const CreateCategorySchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be 100 characters or fewer"),
  slug: z
    .string()
    .max(120, "Slug must be 120 characters or fewer")
    .regex(/^[a-z0-9-]*$/, "Slug must be lowercase alphanumeric with hyphens only")
    .optional(),
  description: z.string().max(500, "Description must be 500 characters or fewer").optional(),
});

export const UpdateCategorySchema = z.object({
  name: z.string().min(1, "Name is required").max(100).optional(),
  slug: z
    .string()
    .max(120)
    .regex(/^[a-z0-9-]*$/, "Slug must be lowercase alphanumeric with hyphens only")
    .optional(),
  description: z.string().max(500).nullable().optional(),
});

export type CreateCategoryInput = z.infer<typeof CreateCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof UpdateCategorySchema>;
