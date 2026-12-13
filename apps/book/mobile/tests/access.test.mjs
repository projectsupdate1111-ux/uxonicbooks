import test from "node:test";
import assert from "node:assert/strict";
import {
  accessHelpers,
  assertWrite,
  allowedActions,
  daysRemaining,
} from "../src/lib/access.ts";
const base = {
  org_id: "org-a",
  role: "admin",
  org_status: "active",
  writable: true,
  permissions: ["billing.documents.create"],
  modules: ["billing"],
  features: { exports: true },
  usage: { seats: 1 },
  subscription: {
    status: "active",
    plan_code: "suite",
    plan_name: "Suite",
    trial_ends_at: null,
    current_period_end: null,
  },
};
test("administrator role never substitutes for an explicit permission", () => {
  const access = { ...base, permissions: [] };
  assert.equal(accessHelpers(access).can("org.settings.manage"), false);
  assert.throws(
    () => assertWrite(access, "org.settings.manage"),
    /write_not_allowed/,
  );
  assert.equal(allowedActions(access).length, 0);
});
test("write requires permission, writable subscription and module", () => {
  assert.doesNotThrow(() =>
    assertWrite(base, "billing.documents.create", "billing"),
  );
  for (const patch of [
    { writable: false },
    { permissions: [] },
    { modules: [] },
    { org_status: "suspended" },
  ]) {
    assert.throws(
      () =>
        assertWrite(
          { ...base, ...patch },
          "billing.documents.create",
          "billing",
        ),
      /write_not_allowed/,
    );
  }
});
test("feature and module helpers fail closed", () => {
  const helpers = accessHelpers(base);
  assert.equal(helpers.hasFeature("exports"), true);
  assert.equal(helpers.hasFeature("unknown"), false);
  assert.equal(helpers.hasModule("hr"), false);
});
test("workspace switch cannot retain actions from the previous plan", () => {
  assert.deepEqual(
    allowedActions(base).map((item) => item.key),
    ["invoice", "instant"],
  );
  assert.deepEqual(
    allowedActions({
      ...base,
      modules: ["crm"],
      permissions: ["crm.records.create"],
    }).map((item) => item.key),
    ["lead"],
  );
});
test("self check-in requires both HR access and a linked employee", () => {
  assert.equal(allowedActions({ ...base, modules: ["hr"] }, false).length, 0);
  assert.deepEqual(
    allowedActions({ ...base, modules: ["hr"] }, true).map((item) => item.key),
    ["check-in"],
  );
  assert.equal(allowedActions({ ...base, modules: [] }, true).length, 0);
});
test("expiry calculations do not invent trial duration", () => {
  const now = Date.parse("2026-12-05T00:00:00Z");
  assert.equal(daysRemaining(null, now), null);
  assert.equal(daysRemaining("invalid", now), null);
  assert.equal(daysRemaining("2026-12-04T00:00:00Z", now), 0);
  assert.equal(daysRemaining("2026-12-05T01:00:00Z", now), 1);
});
