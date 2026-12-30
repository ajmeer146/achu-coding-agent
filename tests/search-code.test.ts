import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs/promises";
import path from "node:path";
import { Workspace } from "../src/tools/workspace.js";
import { searchCode } from "../src/tools/search-code.js";
import { CodeIndexer } from "../src/tools/indexer.js";

test("searchCode - incremental indexing and targeted search", async () => {
  const root = path.join(process.cwd(), "test-workspace-search");
  await fs.mkdir(root, { recursive: true });

  try {
    const ws = new Workspace(root);
    await ws.write("index.ts", `
      import { util } from "./util";
      export class Main {
        run() {}
      }
      export const config = {};
      export async function start() {}
    `);
    
    await ws.write("util.ts", `
      export function util() { return 1; }
    `);

    // Give it a small delay for mtime resolution
    await new Promise(r => setTimeout(r, 100));

    // Test text search
    const textRes = await searchCode(ws, "run()", "text");
    assert(textRes.includes("index.ts"), "Should find text in index.ts");

    // Test symbol search
    const symRes1 = await searchCode(ws, "Main", "symbol");
    assert(symRes1.includes("index.ts") && symRes1.includes("[class]"), "Should find class Main");

    const symRes2 = await searchCode(ws, "start", "symbol");
    assert(symRes2.includes("index.ts") && symRes2.includes("[function]"), "Should find function start");

    const symRes3 = await searchCode(ws, "util", "symbol");
    assert(symRes3.includes("util.ts") && symRes3.includes("[function]"), "Should find function util in util.ts");

    // Test export const
    const symRes4 = await searchCode(ws, "config", "symbol");
    assert(symRes4.includes("index.ts") && symRes4.includes("[export]"), "Should find exported const config");

    // Test imports search
    const impRes = await searchCode(ws, "./util", "imports");
    assert(impRes.includes("index.ts") && impRes.includes("import"), "Should find import in index.ts");

    // Test path search
    const pathRes = await searchCode(ws, "util.ts", "path");
    assert(pathRes.includes("util.ts"), "Should find path");

  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("concurrent searches isolate workspaces and share a completed index", async () => {
  const root = await fs.mkdtemp(path.join(process.cwd(), "index-test-"));
  try {
    const [one, two] = await Promise.all(["one", "two"].map(async name => {
      const dir = path.join(root, name);
      await fs.mkdir(dir);
      await fs.writeFile(path.join(dir, name + ".ts"), "export const item = 1;");
      return new Workspace(dir);
    }));
    const search = (ws: Workspace) => searchCode(ws, ".ts", "path");
    assert.deepStrictEqual(await Promise.all([search(one), search(two), search(one)]),
      ["one.ts", "two.ts", "one.ts"]);
    assert.strictEqual(await search(two), "two.ts");
    one.setRoot(two.root);
    assert.strictEqual(await search(one), "two.ts");
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("search refreshes edits, renames, deletions and root changes without a timer", async () => {
  const root = await fs.mkdtemp(path.join(process.cwd(), "refresh-test-"));
  try {
    const ws = new Workspace(root);
    await ws.write("same.ts", "export const first = 1;");
    const timestamp = (await fs.stat(ws.resolve("same.ts"))).mtime;
    assert.match(await searchCode(ws, "first", "symbol"), /same.ts/);
    await ws.writeBuffer("same.ts", Buffer.from("export const other = 1;"));
    await fs.utimes(ws.resolve("same.ts"), timestamp, timestamp);
    assert.match(await searchCode(ws, "other", "symbol"), /same.ts/);
    await fs.rename(ws.resolve("same.ts"), ws.resolve("new.ts"));
    ws.invalidateIndex();
    assert.equal(await searchCode(ws, ".ts", "path"), "new.ts");
    await ws.write("new.ts", "x".repeat(513 * 1024));
    assert.match(await searchCode(ws, "other", "symbol"), /No symbols/);
    await fs.unlink(ws.resolve("new.ts"));
    ws.invalidateIndex();
    assert.match(await searchCode(ws, ".ts", "path"), /No paths/);
    await ws.write("nested/same.ts", "export const inner = 1;");
    ws.setRoot(path.join(root,"nested"));
    assert.equal(await searchCode(ws, ".ts", "path"), "same.ts");
    ws.setRoot(root);
    assert.equal(await searchCode(ws, ".ts", "path"), path.join("nested","same.ts"));
  } finally {
    await fs.rm(root, {recursive:true,force:true});
  }
});
