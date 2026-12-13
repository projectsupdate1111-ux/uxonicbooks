import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import type { DocItemRow, OrganizationRow } from "@/lib/database.types";
import type { Doc } from "./api";
export const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export async function shareHtml(html: string) {
  if (Platform.OS === "web") {
    await Print.printAsync({ html });
    return;
  }
  const file = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync()))
    throw new Error("sharing_unavailable");
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
  });
}
export function shareBillingPdf(
  doc: Doc,
  items: DocItemRow[],
  seller: OrganizationRow,
) {
  const h = escapeHtml;
  const money = (n: number) => "INR " + n.toFixed(2);
  return shareHtml(
    '<html><head><meta charset="utf-8"><style>body{font:14px Arial;padding:32px}table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}h1{font-size:24px}</style></head><body><h1>' +
      h(seller.name) +
      "</h1><p>GSTIN: " +
      h(seller.gstin || "—") +
      "</p><h2>" +
      h(doc.kind) +
      " " +
      h(doc.number || "DRAFT") +
      "</h2><p>Issued " +
      h(doc.issue_date) +
      " · Due / valid until " +
      h(doc.end_date) +
      "</p><h3>Bill to: " +
      h(doc.bill_to.name) +
      "</h3><p>" +
      h(
        [
          doc.bill_to.line1,
          doc.bill_to.line2,
          doc.bill_to.city,
          doc.bill_to.pincode,
        ]
          .filter(Boolean)
          .join(", "),
      ) +
      "<br>GSTIN: " +
      h(doc.bill_to.gstin || "—") +
      " · Place of supply: " +
      h(doc.place_of_supply) +
      "</p><table><tr><th>Item / HSN</th><th>Qty</th><th>Rate</th><th>Discount</th><th>GST</th><th>Amount</th></tr>" +
      items
        .map(
          (x) =>
            "<tr><td>" +
            h(x.description) +
            " / " +
            h(x.hsn_sac) +
            "</td><td>" +
            h(x.quantity) +
            "</td><td>" +
            money(x.rate) +
            "</td><td>" +
            h(x.discount_pct) +
            "%</td><td>" +
            h(x.tax_rate) +
            "%</td><td>" +
            money(x.amount) +
            "</td></tr>",
        )
        .join("") +
      "</table>" +
      (
        [
          "subtotal",
          "discount_total",
          "taxable_total",
          "cgst",
          "sgst",
          "igst",
          "round_off",
          "total",
        ] as const
      )
        .map(
          (k) =>
            "<p>" + h(k.replaceAll("_", " ")) + ": " + money(doc[k]) + "</p>",
        )
        .join("") +
      ("balance" in doc
        ? "<p>Paid: " +
          money(doc.amount_paid) +
          " · Balance: " +
          money(doc.balance) +
          "</p>"
        : "") +
      "<p>" +
      h(doc.notes) +
      "</p><p>" +
      h(doc.terms) +
      "</p></body></html>",
  );
}
