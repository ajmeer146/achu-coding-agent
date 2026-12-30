import fs from "node:fs/promises";
import path from "node:path";
import { Workspace } from "./workspace.js";
import { CodeIndexer } from "./indexer.js";

// A workspace can change roots. Never share an index across roots or sessions.
const indexes = new WeakMap<Workspace, {
  root: string;
  index: CodeIndexer;
  pending?: Promise<void>;
  scanningRevision?: number;
}>();

async function workspaceIndex(workspace: Workspace, retry = true): Promise<CodeIndexer> {
  const root = workspace.root;
  let entry = indexes.get(workspace);
  if (!entry || entry.root !== root) {
    entry = { root, index: new CodeIndexer() };
    indexes.set(workspace, entry);
  }
  const current = entry;
  const revision = workspace.indexRevision;
  if (!current.pending) current.scanningRevision = revision;
  current.pending ??= current.index.ensureIndexed(root, workspace).finally(() => {
    current.pending = undefined;
  });
  try {
    await current.pending;
  } catch (error) {
    if (indexes.get(workspace) === current) indexes.delete(workspace);
    throw error;
  }
  if (root !== workspace.root || indexes.get(workspace) !== current) {
    throw new Error("Workspace changed during search. Please retry.");
  }
  // If an edit raced the shared scan, refresh once before publishing results.
  if (revision !== workspace.indexRevision || current.scanningRevision !== workspace.indexRevision) {
    if (retry) return workspaceIndex(workspace, false);
    throw new Error("Workspace changed during indexing. Please retry.");
  }
  return current.index;
}

export async function searchCode(
  workspace: Workspace,
  query: string,
  searchType: "text" | "symbol" | "path" | "imports" = "text"
): Promise<string> {
  const root = workspace.root;
  const index = await workspaceIndex(workspace);
  function checkRoot() {
    if (root !== workspace.root) throw new Error("Workspace changed during search. Please retry.");
  }
  checkRoot();

  if (searchType === "symbol") {
    const results = index.searchSymbols(query);
    if (results.length === 0) return `No symbols found matching "${query}".`;
    if (results.length > 100) return results.slice(0, 100).join("\n") + `\n... (and ${results.length - 100} more)`;
    return results.join("\n");
  }

  if (searchType === "imports") {
    const results = index.searchImports(query);
    if (results.length === 0) return `No imports found matching "${query}".`;
    if (results.length > 100) return results.slice(0, 100).join("\n") + `\n... (and ${results.length - 100} more)`;
    return results.join("\n");
  }

  const files = index.getFiles();

  if (searchType === "path") {
    const lowerQuery = query.toLowerCase();
    const matchedPaths = files.filter(f => f.toLowerCase().includes(lowerQuery));
    if (matchedPaths.length === 0) return `No paths found matching "${query}".`;
    if (matchedPaths.length > 100) return matchedPaths.slice(0, 100).join("\n") + `\n... (and ${matchedPaths.length - 100} more)`;
    return matchedPaths.join("\n");
  }

  // Text search
  const matches: string[] = [];
  const needle = query.toLowerCase();

  for (const file of files) {
    checkRoot();
    const absolutePath = workspace.resolve(file);
    let content: string;
    try {
      content = await fs.readFile(absolutePath, "utf8");
    } catch {
      continue;
    }

    checkRoot();
    const lines = content.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (line.toLowerCase().includes(needle)) {
        matches.push(`${file}:${index + 1}: ${line.trim()}`);
      }
    });

    if (matches.length >= 100) {
      break;
    }
  }

  if (matches.length === 0) {
    return `No text matches found for "${query}".`;
  }

  return matches.join("\n");
}
