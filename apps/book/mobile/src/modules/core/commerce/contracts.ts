import { z } from "zod";
export const checkoutStatusSchema = z.object({ enabled: z.boolean() });
export const checkoutOrderSchema = z.object({
  key_id: z.string().min(1),
  order_id: z.string().min(1),
  amount: z.number().int().positive(),
  currency: z.literal("INR"),
  description: z.string(),
  org_name: z.string(),
  prefill: z.object({ email: z.string(), contact: z.string() }),
});
export const paymentProofSchema = z.object({
  order_id: z.string().min(1),
  payment_id: z.string().min(1),
  signature: z.string().min(1),
});
export type PaymentProof = z.infer<typeof paymentProofSchema>;
export type CheckoutOrder = z.infer<typeof checkoutOrderSchema>;
