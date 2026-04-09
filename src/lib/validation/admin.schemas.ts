import { z } from "zod";

export const OrderStatusUpdateSchema = z.object({
  status: z.enum(["PLACED", "SHIPPED", "DELIVERED", "CANCELLED"]),
});

export const UserRoleUpdateSchema = z.object({
  role: z.enum(["CUSTOMER", "ADMIN"]),
});

export type OrderStatusUpdateInput = z.infer<typeof OrderStatusUpdateSchema>;
export type UserRoleUpdateInput = z.infer<typeof UserRoleUpdateSchema>;
