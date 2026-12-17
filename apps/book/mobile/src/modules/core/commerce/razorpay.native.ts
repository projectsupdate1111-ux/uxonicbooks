import Constants, { AppOwnership } from "expo-constants";
import { NativeModules } from "react-native";
import type { CheckoutOrder, PaymentProof } from "./contracts";
import { requestWebViewCheckout } from "./RazorpayWebViewModal";

interface RazorpayCheckoutModule {
  open(options: Record<string, unknown>): Promise<{
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }>;
}

function getRazorpayCheckout(): RazorpayCheckoutModule | null {
  if (
    Constants.appOwnership === AppOwnership.Expo ||
    Constants.expoGoConfig != null ||
    !NativeModules.RNRazorpayCheckout?.open
  ) {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("react-native-razorpay") as
      | { default?: RazorpayCheckoutModule }
      | RazorpayCheckoutModule;
    const checkout =
      "default" in mod && mod.default
        ? mod.default
        : (mod as RazorpayCheckoutModule);
    return typeof checkout?.open === "function" ? checkout : null;
  } catch {
    return null;
  }
}

export async function openCheckout(
  order: CheckoutOrder,
): Promise<PaymentProof> {
  const RazorpayCheckout = getRazorpayCheckout();
  if (!RazorpayCheckout) {
    return requestWebViewCheckout(order);
  }
  try {
    const payment = await RazorpayCheckout.open({
      key: order.key_id,
      order_id: order.order_id,
      amount: order.amount,
      currency: order.currency,
      name: "UXONIC",
      description: order.description,
      prefill: order.prefill,
    });
    if (payment.razorpay_order_id !== order.order_id)
      throw new Error("invalid_signature");
    return {
      order_id: payment.razorpay_order_id,
      payment_id: payment.razorpay_payment_id,
      signature: payment.razorpay_signature,
    };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error.code === 2 || error.code === "2")
    )
      throw new Error("payment_cancelled");
    throw error;
  }
}
