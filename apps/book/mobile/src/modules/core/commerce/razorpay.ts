import type { CheckoutOrder, PaymentProof } from "./contracts";
export async function openCheckout(
  _order: CheckoutOrder,
): Promise<PaymentProof> {
  throw new Error("native_checkout_required");
}
