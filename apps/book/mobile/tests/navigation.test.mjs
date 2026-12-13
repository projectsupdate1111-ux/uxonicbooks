import test from "node:test";
import assert from "node:assert/strict";
import { moduleHref } from "../src/lib/navigation.ts";

test("module shortcuts open destinations directly so Back returns to the previous page", () => {
  assert.equal(moduleHref("crm"), "/(app)/crm");
  assert.equal(moduleHref("billing"), "/(app)/billing");
  assert.equal(moduleHref("erp"), "/(app)/erp");
  assert.equal(moduleHref("hr"), "/(app)/hr");
  assert.deepEqual(moduleHref("billing", "New invoice"), {
    pathname: "/(app)/billing/new",
    params: { kind: "invoice" },
  });
  assert.equal(moduleHref("billing", "Instant bill"), "/(app)/billing/instant-bill");
  assert.deepEqual(moduleHref("crm", "New lead"), {
    pathname: "/(app)/crm/edit",
    params: { kind: "leads" },
  });
  assert.equal(moduleHref("erp", "Add product"), "/(app)/erp/product-edit");
});
