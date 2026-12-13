/**
 * Razorpay wrapper — works in both Expo Go and dev/production builds.
 *
 * In Expo Go, react-native-razorpay native module is not available.
 * We detect this at runtime and fall back gracefully so the rest of
 * the app continues to work. The manual UPI/bank payment path is shown
 * when online checkout is unavailable.
 */

export interface RazorpayOptions {
  key: string;
  order_id: string;
  name?: string;
  description?: string;
  prefill?: Record<string, string>;
  theme?: { color?: string };
  [key: string]: unknown;
}

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

function isAvailable(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("react-native-razorpay");
    return !!(mod && (mod.default ?? mod).open);
  } catch {
    return false;
  }
}

export async function openRazorpay(
  options: RazorpayOptions,
): Promise<RazorpaySuccessResponse> {
  if (!isAvailable()) {
    throw new Error(
      "checkout_unavailable: Razorpay is not available in Expo Go. Use a development build or the manual payment option.",
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require("react-native-razorpay");
  const RazorpayCheckout = mod.default ?? mod;
  return RazorpayCheckout.open(options) as Promise<RazorpaySuccessResponse>;
}
