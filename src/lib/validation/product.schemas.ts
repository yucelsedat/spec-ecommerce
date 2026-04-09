import { z } from "zod";

export const CreateProductSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(200, "Name must be 200 characters or fewer"),
  description: z
    .string()
    .min(1, "Description is required")
    .max(2000, "Description must be 2000 characters or fewer"),
  price: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, "Price must be a positive number with up to 2 decimal places")
    .refine((val) => parseFloat(val) > 0, { message: "Price must be greater than 0" }),
  imageUrl: z.string().url("Image URL must be a valid URL"),
  stock: z
    .number({ invalid_type_error: "Stock must be a number" })
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative"),
  categoryIds: z.array(z.string().cuid("Invalid category ID")).optional(),
});

export const UpdateProductSchema = CreateProductSchema.partial();

export type CreateProductInput = z.infer<typeof CreateProductSchema>;
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>;
