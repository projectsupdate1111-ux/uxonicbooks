import { useRef } from "react";
import { Linking, Modal, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/theme/ThemeProvider";
import { Button, Text } from "@/components/ui";
export function BarcodeScanner({
  visible,
  onScanned,
  onClose,
}: {
  visible: boolean;
  onScanned: (barcode: string) => void;
  onClose: () => void;
}) {
  return visible ? (
    <ActiveScanner onScanned={onScanned} onClose={onClose} />
  ) : null;
}
function ActiveScanner({
  onScanned,
  onClose,
}: {
  onScanned: (barcode: string) => void;
  onClose: () => void;
}) {
  const [permission, request] = useCameraPermissions();
  const handled = useRef(false);
  const { colors } = useTheme();
  return (
    <Modal visible onRequestClose={onClose} animationType="slide">
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={{ padding: 16, gap: 16 }}>
          <Button title="Close scanner" variant="secondary" onPress={onClose} />
          <Text size="title" medium>
            Scan a product barcode
          </Text>
        </View>
        {permission?.granted ? (
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: [
                "ean13",
                "ean8",
                "upc_a",
                "upc_e",
                "code128",
                "code39",
                "qr",
              ],
            }}
            onBarcodeScanned={({ data }) => {
              if (handled.current) return;
              handled.current = true;
              onScanned(data);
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
