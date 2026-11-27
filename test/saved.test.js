import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server.js";

test("saved jobs can be added, listed, persisted and removed", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "job-board-test-"));
  const savedPath = join(dir, "saved.json");
  let server;
  t.after(async () => {
    if (server?.listening) await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  });
  async function start() {
    server = createApp({ savedPath });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    return `http://127.0.0.1:${server.address().port}`;
  }
  let base = await start();
  const post = (id) => fetch(`${base}/api/saved`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: id }) });
  const get = async () => (await fetch(`${base}/api/saved`)).json();
  assert.deepEqual(await get(), []);
  assert.equal((await post("missing")).status, 404);
  assert.equal((await fetch(`${base}/api/saved`, { method: "POST", body: "bad json" })).status, 400);
  assert.equal((await post(null)).status, 400);
  assert.equal((await post(42)).status, 400);
  assert.equal((await post("j1")).status, 200);
  assert.equal((await post("j1")).status, 200);
  assert.deepEqual((await get()).map((job) => job.id), ["j1"]);
  const concurrent = await Promise.all([post("j2"), post("j3"), post("j2")]);
  assert.ok(concurrent.every((response) => response.status === 200));
  assert.deepEqual(new Set((await get()).map((job) => job.id)), new Set(["j1", "j2", "j3"]));
  await fetch(`${base}/api/saved/j2`, { method: "DELETE" });
  await fetch(`${base}/api/saved/j3`, { method: "DELETE" });
  await new Promise((resolve) => server.close(resolve));
  base = await start();
  assert.deepEqual((await get()).map((job) => job.id), ["j1"]);
  assert.equal((await fetch(`${base}/api/saved/j1`, { method: "DELETE" })).status, 200);
  assert.deepEqual(await get(), []);
  assert.equal((await fetch(`${base}/api/saved/missing`, { method: "DELETE" })).status, 404);
  assert.deepEqual(await get(), []);
});
