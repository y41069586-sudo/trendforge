import { test } from "node:test";
import assert from "node:assert/strict";
import { serverCheck } from "./cloud.ts";
const input = { key: "fixture", universe: "1", place: "2", version: "3" };
const path =
  "universes/1/places/2/versions/3/luau-execution-sessions/s/tasks/t";
const ok = { state: "COMPLETE", output: { results: ["risebrick-logic-v1"] } };
const pause = async () => {};
test("version-specific server check polls and reads all pages without logging contents", async () => {
  const rows = [
    { path },
    { state: "PROCESSING" },
    ok,
    { nextPageToken: "next" },
    {},
  ];
  const report = await serverCheck(
    input,
    undefined,
    async (url, init) => {
      assert.equal(init.redirect, "error");
      assert.ok(
        url.startsWith(
          "https://apis.roblox.com/cloud/v2/universes/1/places/2/versions/3/",
        ),
      );
      if (rows.length === 1) assert.match(url, /pageToken=next/);
      return Response.json(rows.shift());
    },
    pause,
  );
  assert.equal(rows.length, 0);
  assert.equal(report.version, "3");
});
test("reject failures, wrong place, missing proof and log errors", async () => {
  for (const rows of [
    [{ path: "unexpected" }],
    [{ path }, { state: "FAILED" }],
    [{ path }, { state: "COMPLETE" }],
    [
      { path },
      ok,
      {
        luauExecutionSessionTaskLogs: [
          { structuredMessages: [{ messageType: "ERROR" }] },
        ],
      },
    ],
  ]) {
    await assert.rejects(
      serverCheck(
        input,
        undefined,
        async () => Response.json(rows.shift()),
        pause,
      ),
    );
  }
});
test("saving a test version explicitly disables publishing", async () => {
  const rows = [
    { path: "operations/a" },
    {
      done: true,
      response: { path: "assets/2", revisionId: "3", isPublished: false },
    },
    { path },
    ok,
    {},
  ];
  const { writeFileSync, mkdtempSync } = await import("node:fs");
  const file =
    mkdtempSync((await import("node:os")).tmpdir() + "/rb-") + "/game.rbxlx";
  writeFileSync(file, "fixture");
  await serverCheck(
    { ...input, version: undefined },
    file,
    async (_, init) => {
      if (rows.length === 5) {
        assert.equal(init.method, "PATCH");
        assert.equal(
          JSON.parse(String((init.body as FormData).get("request"))).published,
          false,
        );
      }
      return Response.json(rows.shift());
    },
    pause,
  );
  assert.equal(rows.length, 0);
});
