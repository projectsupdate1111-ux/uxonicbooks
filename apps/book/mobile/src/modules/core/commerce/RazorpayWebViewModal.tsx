import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { X } from "lucide-react-native";
import { Text } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";
import type { CheckoutOrder, PaymentProof } from "./contracts";

interface PendingRequest {
  order: CheckoutOrder;
  resolve: (proof: PaymentProof) => void;
  reject: (error: Error) => void;
}

type Listener = (req: PendingRequest | null) => void;
let activeListener: Listener | null = null;
let pendingRequest: PendingRequest | null = null;

export function requestWebViewCheckout(
  order: CheckoutOrder,
): Promise<PaymentProof> {
  return new Promise((resolve, reject) => {
    if (pendingRequest) {
      pendingRequest.reject(new Error("payment_cancelled"));
    }
    pendingRequest = { order, resolve, reject };
    activeListener?.(pendingRequest);
  });
}

function buildCheckoutHtml(order: CheckoutOrder): string {
  const options = JSON.stringify({
    key: order.key_id,
    order_id: order.order_id,
    amount: order.amount,
    currency: order.currency,
    name: "UXONIC",
    description: order.description,
    prefill: order.prefill ?? {},
    theme: { color: "#111114" },
  });

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
  <title>UXONIC Checkout</title>
  <style>
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      background: #fafaf7;
      color: #111114;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .status { font-size: 14px; color: #4f4f59; text-align: center; padding: 24px; }
  </style>
</head>
<body>
  <div class="status" id="status">Opening Razorpay Checkout…</div>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <script>
    (function () {
      function send(payload) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }
      if (!window.Razorpay) {
        document.getElementById("status").textContent = "Unable to load Razorpay Checkout.";
        send({ type: "error", message: "checkout_unavailable" });
        return;
      }
      var opts = ${options};
      opts.handler = function (res) {
        send({ type: "success", data: res });
      };
      opts.modal = {
        ondismiss: function () {
          send({ type: "cancel" });
        }
      };
      var rzp = new window.Razorpay(opts);
      rzp.on("payment.failed", function (resp) {
        var msg = (resp && resp.error && resp.error.description) || "payment_failed";
        send({ type: "failed", message: msg });
      });
      rzp.open();
    })();
  </script>
</body>
</html>`;
}

export function RazorpayCheckoutHost() {
  const [current, setCurrent] = useState<PendingRequest | null>(pendingRequest);
  const [loading, setLoading] = useState(true);
  const { colors } = useTheme();

  useEffect(() => {
    activeListener = setCurrent;
    return () => {
      if (activeListener === setCurrent) activeListener = null;
    };
  }, []);

  const closeWithCancel = () => {
    const req = current;
    pendingRequest = null;
    setCurrent(null);
    setLoading(true);
    req?.reject(new Error("payment_cancelled"));
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    const req = current;
    if (!req) return;
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type: string;
        message?: string;
        data?: {
          razorpay_order_id?: string;
          razorpay_payment_id?: string;
          razorpay_signature?: string;
        };
      };
      if (msg.type === "success" && msg.data) {
        const orderId = msg.data.razorpay_order_id ?? "";
        const paymentId = msg.data.razorpay_payment_id ?? "";
        const signature = msg.data.razorpay_signature ?? "";
        pendingRequest = null;
        setCurrent(null);
        setLoading(true);
        if (orderId !== req.order.order_id || !paymentId || !signature) {
          req.reject(new Error("invalid_signature"));
          return;
        }
        req.resolve({
          order_id: orderId,
          payment_id: paymentId,
          signature,
        });
      } else if (msg.type === "cancel") {
        closeWithCancel();
      } else if (msg.type === "error") {
        pendingRequest = null;
        setCurrent(null);
        setLoading(true);
        req.reject(new Error(msg.message || "payment_failed"));
      }
    } catch {
      // Ignore malformed messages from third-party scripts.
    }
  };

  return (
    <Modal
      visible={!!current}
      animationType="slide"
      onRequestClose={closeWithCancel}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            backgroundColor: colors.surface,
          }}
        >
          <Text size="title" medium>
            UXONIC Checkout
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close checkout"
            onPress={closeWithCancel}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.surface2,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X color={colors.text} size={18} />
          </Pressable>
        </View>
        {current && (
          <View style={{ flex: 1 }}>
            {loading && (
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  zIndex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors.bg,
                }}
              >
                <ActivityIndicator color={colors.text} />
              </View>
            )}
            <WebView
              originWhitelist={["*"]}
              source={{
                html: buildCheckoutHtml(current.order),
                baseUrl: "https://uxonicdigital.com",
              }}
              javaScriptEnabled
              domStorageEnabled
              onLoadEnd={() => setLoading(false)}
              onMessage={handleMessage}
              onShouldStartLoadWithRequest={(request) => {
                const url = request.url;
                if (
                  url.startsWith("http://") ||
                  url.startsWith("https://") ||
                  url.startsWith("about:")
                ) {
                  return true;
                }
                void Linking.openURL(url).catch(() => {});
                return false;
              }}
            />
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}
