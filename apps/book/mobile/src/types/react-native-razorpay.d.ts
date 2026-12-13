/**
 * Minimal ambient type declaration for react-native-razorpay.
 * The package ships no types. This covers the subset used in Phase 3.
 */
declare module "react-native-razorpay" {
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

  const RazorpayCheckout: {
    open(options: RazorpayOptions): Promise<RazorpaySuccessResponse>;
  };

  export default RazorpayCheckout;
}
