import { useRef, useState } from "react";
import { Linking, Modal, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeProvider";
import { Button, Text } from "@/components/ui";
export function BarcodeScanner({
  visible,
  onScanned,
  onClose,
  continuous = false,
  status,
  qrOnly = false,
}: {
  visible: boolean;
  onScanned: (barcode: string) => void | Promise<void>;
  onClose: () => void;
  continuous?: boolean;
  status?: string;
  qrOnly?: boolean;
}) {
  return visible ? (
    <ActiveScanner onScanned={onScanned} onClose={onClose} continuous={continuous} status={status} qrOnly={qrOnly} />
  ) : null;
}
function ActiveScanner({
  onScanned,
  onClose,
  continuous,
  status,
  qrOnly,
}: {
  onScanned: (barcode: string) => void | Promise<void>;
  onClose: () => void;
  continuous: boolean;
  status?: string;
  qrOnly: boolean;
}) {
  const [permission, request] = useCameraPermissions();
  const handled = useRef(false);
  const [ready, setReady] = useState(true);
  const { colors } = useTheme();
  return (
    <Modal visible onRequestClose={onClose} animationType="slide">
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={{ padding: 16, gap: 16 }}>
          <Button title="Close scanner" variant="secondary" onPress={onClose} />
          {continuous && !ready && <Button title="Scan next item" onPress={() => { handled.current = false; setReady(true); }} />}
          {!!status && <Text>{status}</Text>}
          <Text size="title" medium>
            {qrOnly ? "Scan the QR code on the computer" : "Scan a product barcode"}
          </Text>
        </View>
        {permission?.granted ? (
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: qrOnly ? ["qr"] : [
                "ean13",
                "ean8",
                "upc_a",
                "upc_e",
                "code128",
                "code39",
              ],
            }}
            onBarcodeScanned={async ({ data }) => {
              if (handled.current) return;
              handled.current = true;
              if (continuous) setReady(false);
              await onScanned(data);
            }}
          />
        ) : (
          <View style={{ padding: 24, gap: 16 }}>
            <Text>Camera access is used only while scanning a barcode.</Text>
            <Button
              title={
                permission?.canAskAgain === false
                  ? "Open camera settings"
                  : "Allow camera access"
              }
              onPress={() => {
                if (permission?.canAskAgain === false)
                  void Linking.openSettings();
                else void request();
              }}
            />
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}
