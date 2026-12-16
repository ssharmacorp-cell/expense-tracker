import test from "node:test";
import assert from "node:assert/strict";
import { ledger } from "./server.js";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
async function start(t, file = ":memory:") {
  const s = ledger(file).listen(0, "127.0.0.1");
  await once(s, "listening");
  t.after(() => {
    if (s.listening) s.close();
  });
  const call = (method = "GET", body, path = "/entries", headers = {}) =>
    fetch("http://127.0.0.1:" + s.address().port + path, {
      method,
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json", ...headers },
    });
  return { call, s };
}
const item = {
  day: "2026-02-01",
  label: "Coffee",
  category: "Food",
  cents: -321,
};
test("save, restart, edit and delete", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "folio-"));
  try {
    const path = join(dir, "test.sqlite");
    const first = await start(t, path);
    assert.equal((await first.call("POST", item)).status, 201);
    await new Promise((resolve) => first.s.close(resolve));
    const { call } = await start(t, path);
    assert.deepEqual(await (await call()).json(), [{ id: 1, ...item }]);
    const income = { ...item, category: "Salary", cents: 520000 };
    assert.equal((await call("PUT", income, "/entries/1")).status, 200);
    assert.deepEqual(await (await call()).json(), [{ id: 1, ...income }]);
    assert.equal((await call("DELETE", undefined, "/entries/1")).status, 200);
    assert.deepEqual(await (await call()).json(), []);
    assert.equal((await call("DELETE", undefined, "/entries/1")).status, 404);
  } finally {
    t.after(() => rmSync(dir, { recursive: true, force: true }));
  }
});
test("reject malformed transactions", async (t) => {
  const { call } = await start(t);
  for (const bad of [
    { day: "2026-02-30" },
    { cents: 0 },
    { cents: -0.9 },
    { label: " " },
    { category: "Salary" },
  ])
    assert.equal((await call("POST", { ...item, ...bad })).status, 400);
});
test("block foreign origins and direct database download", async (t) => {
  const { call } = await start(t);
  assert.equal(
    (await call("POST", item, "/entries", { Origin: "https://example.org" }))
      .status,
    403,
  );
  assert.equal((await call("GET", undefined, "/ledger.sqlite")).status, 404);
});
