import test from "node:test";
import assert from "node:assert/strict";
import { callbackCode, oncePerCode } from "../src/lib/callback.ts";
test("callback accepts only the registered native destination and a code", () => {
  assert.equal(
    callbackCode("uxonicbooks://auth/callback?code=one-use-code"),
    "one-use-code",
  );
  for (const url of [
    "https://example.com/auth/callback?code=x",
    "uxonicbooks://other/callback?code=x",
    "uxonicbooks://auth/callback",
    "uxonicbooks://auth/callback?error=denied&code=x",
  ])
    assert.throws(() => callbackCode(url));
});
test("browser result and deep link exchange one-use code only once", async () => {
  let calls = 0;
  const exchange = oncePerCode(async (code) => {
    calls += 1;
    await Promise.resolve();
    return code;
  });
  assert.deepEqual(await Promise.all([exchange("one"), exchange("one")]), [
    "one",
    "one",
  ]);
  assert.equal(calls, 1);
  assert.equal(await exchange("one"), "one");
  assert.equal(calls, 1);
  await exchange("two");
  assert.equal(calls, 2);
});
test("duplicate failed deliveries do not consume the code again", async () => {
  let calls = 0;
  const exchange = oncePerCode(async () => {
    calls++;
    throw new Error("expired");
  });
  await assert.rejects(exchange("old"), /expired/);
  await assert.rejects(exchange("old"), /expired/);
  assert.equal(calls, 1);
});
