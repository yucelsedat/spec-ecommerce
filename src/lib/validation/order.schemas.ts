import { z } from "zod";

// Order placement requires no body — the cart is read from the session user's cart.
// Output types are defined here for use across routes and services.

export const PlaceOrderSchema = z.object({});

export interface OrderItemSnapshot {
  id: string;
  productId: string | null;
  snapshotName: string;
  snapshotPrice: string;
  quantity: number;
  subtotal: string;
}

export interface OrderConfirmationDTO {
  id: string;
  status: string;
  totalAmount: string;
  placedAt: Date;
  items: OrderItemSnapshot[];
}

export interface OrderSummaryDTO {
  id: string;
  status: string;
  totalAmount: string;
  placedAt: Date;
  itemCount: number;
}

export type PlaceOrderInput = z.infer<typeof PlaceOrderSchema>;
