import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Button, Text, ErrorState } from "@/components/ui";
import { TextField } from "@/components/ui/FormFields";
import { Choice } from "@/components/ui/Choice";
import { Screen } from "@/modules/core/components/Screen";
import { ProductPicker } from "@/modules/core/components/RecordPickers";
import { useOrg } from "@/lib/org";
import { useBarcodeProduct } from "@/modules/erp/api";
import { useInstantBill } from "../api";
import { BarcodeScanner } from "../components/BarcodeScanner";
import {
  ItemEditor,
  itemDraft,
  itemInput,
  type ItemDraft,
} from "../components/ItemEditor";
import { DocumentTotals } from "../components/DocumentTotals";
import { computeTotals } from "@/domain/billing";
import { db, result } from "@/lib/data";
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
export function InstantBillScreen() {
  const { org, canWrite, hasModule } = useOrg();
  const router = useRouter();
  const save = useInstantBill(org.id);
  const lookup = useBarcodeProduct(org.id);
  const [scan, setScan] = useState(false);
  const [pairScan, setPairScan] = useState(false);
  const [items, setItems] = useState<ItemDraft[]>([]);
  const [name, setName] = useState("Walk-in customer");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState<"cash" | "upi" | "card">("cash");
  const [tendered, setTendered] = useState("");
  const [missing, setMissing] = useState(false);
  const [pairCode, setPairCode] = useState("");
  const [counterSession, setCounterSession] = useState<string | null>(null);
  const [counterStatus, setCounterStatus] = useState("");
  const [counterBusy, setCounterBusy] = useState(false);
  const scanSound = useAudioPlayer(require("../../../../assets/scan-success.wav"));
  const soundStatus = useAudioPlayerStatus(scanSound);
  const [soundError, setSoundError] = useState("");
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "doNotMix" })
      .catch((error: unknown) => setSoundError(error instanceof Error ? error.message : "Audio unavailable"));
  }, []);
  const playScanSound = async () => {
    try {
      await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "doNotMix" });
      await scanSound.seekTo(0);
      scanSound.play();
      setSoundError("");
    } catch (error) {
      setSoundError(error instanceof Error ? error.message : "Audio unavailable");
    }
  };
  const pair = async (code = pairCode) => {
    setCounterBusy(true);
    try {
      const session = result(await db().rpc("counter_scan_join", { p_org: org.id, p_code: code.trim() }));
      if (!session) throw new Error("Counter session not found.");
      setCounterSession(session.id);
      setCounterStatus("Connected to counter. Scans will appear on the computer bill.");
    } catch (e) { setCounterStatus(e instanceof Error ? e.message : "Could not connect to counter."); }
    finally { setCounterBusy(false); }
  };
  const sendToCounter = async (code: string) => {
    if (!counterSession) return;
    setCounterBusy(true);
    try {
      const product = result(await db().rpc("counter_scan_add", { p_org: org.id, p_session: counterSession, p_barcode: code }));
      if (!product) throw new Error("Product not found.");
      setCounterStatus(`${product.name} sent to computer bill.`);
      await playScanSound();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Scan failed.";
      if (message.includes("session_closed")) setCounterSession(null);
      setCounterStatus(message);
    } finally { setCounterBusy(false); }
  };
  const totals = computeTotals(items.map(itemInput), false);
  return (
    <Screen title="Instant bill" back>
      <Text size="title" medium>Scan for computer bill</Text>
      {counterSession ? <>
        <Text>Connected to counter</Text>
        {!!(soundError || soundStatus.error) && <Text>Sound error: {soundError || soundStatus.error}</Text>}
        <Button title="Disconnect from counter" variant="secondary" onPress={() => { void db().rpc("counter_scan_leave", { p_session: counterSession }); setCounterSession(null); setCounterStatus(""); }} />
      </> : <>
        <TextField label="Counter code" value={pairCode} onChange={setPairCode} numeric />
        <Button title="Connect to counter" loading={counterBusy} disabled={pairCode.trim().length !== 6} onPress={() => void pair()} />
        <Button title="Scan counter QR" variant="secondary" onPress={() => setPairScan(true)} />
        <BarcodeScanner visible={pairScan} qrOnly onClose={() => setPairScan(false)} onScanned={(code) => { setPairScan(false); if (!/^\d{6}$/.test(code)) { setCounterStatus("This is not a counter QR code."); return; } setPairCode(code); void pair(code); }} />
      </>}
      {!!counterStatus && <Text>{counterStatus}</Text>}
      {counterSession && <Button title="Scan for computer bill" loading={counterBusy} onPress={() => setScan(true)} />}
      <BarcodeScanner
        visible={scan}
        continuous={!!counterSession}
        status={counterSession ? counterStatus : undefined}
        onClose={() => setScan(false)}
        onScanned={(code) => {
          if (counterSession) return sendToCounter(code);
          setScan(false);
          lookup.mutate(code, {
            onSuccess: (p) => {
              setMissing(!p);
              if (p) setItems((x) => [...x, itemDraft(p)]);
            },
          });
        }}
      />
      {!counterSession && <>
      <Text size="title" medium>Bill on this phone</Text>
      <TextField label="Customer name" value={name} onChange={setName} />
      <TextField label="Phone" value={phone} onChange={setPhone} />
      <ProductPicker onChoose={(p) => setItems([...items, itemDraft(p)])} />
      <Button
        title="Scan barcode"
        disabled={!hasModule("erp")}
        onPress={() => setScan(true)}
      />
      {missing && <Text>No active product matches this barcode.</Text>}
      {lookup.isError && <ErrorState error={lookup.error} />}
      {items.map((item, index) => (
        <ItemEditor
          key={item.key}
          item={item}
          index={index}
          onChange={(v) =>
            setItems(items.map((x) => (x.key === item.key ? v : x)))
          }
          onRemove={() => setItems(items.filter((x) => x.key !== item.key))}
        />
      ))}
      <DocumentTotals totals={totals} />
      <Choice
        label="Payment method"
        value={method}
        options={["cash", "upi", "card"].map((value) => ({
          value,
          label: value,
        }))}
        onChange={(v) => setMethod(v as typeof method)}
      />
      {method === "cash" && (
        <>
          <TextField
            label="Cash received (INR)"
            numeric
            value={tendered}
            onChange={setTendered}
          />
          <Text>
            Change: INR{" "}
            {Math.max(0, Number(tendered) - totals.total).toFixed(2)}
          </Text>
        </>
      )}
      {save.isError && <ErrorState error={save.error} />}
      <Button
        title="Complete paid sale"
        loading={save.isPending}
        disabled={
          !canWrite("billing.documents.create") ||
          !items.length ||
          (method === "cash" && Number(tendered) < totals.total)
        }
        onPress={() =>
          save.mutate(
            {
              name,
              phone,
              method,
              tendered: method === "cash" ? Number(tendered) : undefined,
              items: items.map(itemInput),
            },
            {
              onSuccess: (x) =>
                router.replace({
                  pathname: "/(app)/billing/invoice/[id]",
                  params: { id: x.id },
                }),
            },
          )
        }
      />
      </>}
    </Screen>
  );
}
