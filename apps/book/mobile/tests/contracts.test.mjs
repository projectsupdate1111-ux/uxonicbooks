import test from "node:test";
import assert from "node:assert/strict";
import { accessSchema, deletionSchema } from "../src/modules/core/contracts.ts";
test("malformed access cannot accidentally grant writes", () => {
  for (const value of [
    null,
    {},
    { writable: "true", permissions: ["org.settings.manage"] },
  ]) {
    assert.equal(accessSchema.safeParse(value).success, false);
  }
});
test("unknown deletion outcomes fail closed", () => {
  assert.equal(
    deletionSchema.safeParse([
      { org_id: "a", name: "A", slug: "a", action: "unknown" },
    ]).success,
    false,
  );
  assert.equal(
    deletionSchema.safeParse([
      { org_id: "a", name: "A", slug: "a", action: "blocked" },
    ]).success,
    true,
  );
});
