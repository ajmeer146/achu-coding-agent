import { schemaTask, metadata } from "@trigger.dev/sdk";
import { z } from "zod";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { Workspace } from "../tools/workspace.js";
import { WorkspaceRegistry } from "../tools/workspace-registry.js";
import { GitWorkspace } from "../tools/git-workspace.js";
import { AgentResult } from "../agent.js";
import { validateGitUrl, redactCredentials } from "../tools/git-workspace.js";
import { sanitizeUserFacingError } from "../utils/error-sanitizer.js";

/**
 * Safely get the workspace root path from either Workspace or GitWorkspace.
 * Both classes have a getRoot() method, but this provides a fallback
 * for defense-in-depth against potential runtime issues.
 */
export function getWorkspaceRoot(workspace: Workspace | GitWorkspace): string {
  if (typeof workspace.getRoot === "function") {
    return workspace.getRoot();
  }
  // Fallback: both classes have a `root` property at runtime
  // (Workspace: public readonly; GitWorkspace: private but compiled to regular property)
  return (workspace as { root: string }).root;
}

/**
 * Payload schema for the agent task.
 * Supports multiple execution modes:
 * - Local development: workspaceRoot (uses shared volume)
 * - Cloud production: gitUrl (git checkout per task, no shared volume needed)
 * - Registered workspace: workspaceId (requires prior registration)
 */
export const PlanStepSchema = z.object({
  id: z.string(),
  description: z.string(),
  status: z.enum(["pending", "running", "completed", "failed"]),
  dependsOn: z.array(z.string()).optional(),
  toolType: z.string().optional(),
  target: z.string().optional(),
});

export const AgentTaskPayloadSchema = z.object({
  siteImage: z.string().max(184000).regex(/^[a-zA-Z0-9+/]+={0,2}$/).optional(),
  task: z.string().min(1, "Task description is required"),
  workspaceId: z.string().min(1).optional(),
  workspaceRoot: z.string().min(1).optional(),
  gitUrl: z.string().url().optional(),
  branch: z.string().optional().default("main"),
  sessionId: z.string().optional(),
  requestedVerification: z.string().max(2000).optional(),
  // Accepted only from a trusted server dispatcher after explicit approval.
  gitPushApproved: z.boolean().optional(),
  maxSteps: z.number().int().positive().max(50).optional().default(30),
  maxRecoveryAttempts: z.number().int().nonnegative().max(5).optional().default(5),
  planOnly: z.boolean().optional(),
  approvedPlan: z.array(PlanStepSchema).optional(),
  // Model configuration (optional - can be set via env vars or passed directly)
  nvidiaApiKey: z.string().optional(),
  nvidiaBaseUrl: z.string().optional(),
  nvidiaModel: z.string().optional(),
  // Attached files to populate into the workspace
  files: z.array(z.object({
    path: z.string(),
    content: z.string(),
  })).optional(),
  // Multimodal attachments (images, specs)
  attachments: z.array(z.object({
    name: z.string(),
    type: z.string(),
    content: z.string(),
    size: z.number().optional(),
  })).optional(),
}).refine((data) => data.workspaceId || data.workspaceRoot || data.gitUrl || (data.files && data.files.length > 0) || (data.attachments && data.attachments.length > 0), {
  message: "Either workspaceId, workspaceRoot, gitUrl, or files must be provided",
});

type AgentTaskPayload = z.infer<typeof AgentTaskPayloadSchema>;

export const AgentTaskResultSchema = z.object({
  success: z.boolean(),
  stopReason: z.string().nullable(),
  verificationPassed: z.boolean(),
  completedSteps: z.number(),
  totalSteps: z.number(),
  filesModified: z.array(z.string()),
  artifacts: z.array(z.object({
    path: z.string(),
    content: z.string(),
  })).optional(),
  gitCommitted: z.boolean().optional(),
  gitPushed: z.boolean().optional(),
  error: z.string().optional(),
  qualityScore: z.number().optional(),
  principlesSummary: z.string().optional(),
  plan: z.array(PlanStepSchema).optional(),
});

type AgentTaskResult = z.infer<typeof AgentTaskResultSchema>;

function getWorkspaceRegistry(): WorkspaceRegistry {
  return WorkspaceRegistry.getInstance();
}

function safeMetadataSet(key: string, value: any): void {
  try {
    metadata.set(key, value);
  } catch {}
}

export async function executeAgentTask(payload: AgentTaskPayload): Promise<AgentTaskResult> {
  console.log(`[Trigger.dev] Starting coding agent task`);


  safeMetadataSet("step", 1);
  safeMetadataSet("stepName", "Preparing isolated workspace");
  safeMetadataSet("progress", 10);

    let workspace: Workspace | GitWorkspace;

    if (payload.gitUrl) {
      // Cloud mode: git checkout per task, no shared volume needed
      // Use sanitized URL for logging to avoid credential leaks
      const { sanitizedUrl } = validateGitUrl(payload.gitUrl);
      console.log(`[Trigger.dev] Cloud mode: cloning ${sanitizedUrl} (branch: ${payload.branch})`);
      try {
        // Enable push only if explicitly requested
        const gitWorkspace = new GitWorkspace(payload.gitUrl, { 
          branch: payload.branch,
          pushEnabled: true // Enable push for cloud mode
        });
        await gitWorkspace.init();
        workspace = gitWorkspace;
        console.log(`[Trigger.dev] Git workspace initialized at: ${getWorkspaceRoot(workspace)}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {
          success: false,
          stopReason: `Git clone failed: ${message}`,
          verificationPassed: false,
          completedSteps: 0,
          totalSteps: 0,
          filesModified: [],
          error: `Git clone failed: ${message}`,
        };
      }
    } else if (payload.workspaceRoot) {
      // Local testing mode: register workspace directly in this process
      console.log(`[Trigger.dev] Using workspaceRoot: ${payload.workspaceRoot}`);
      try {
        const registry = getWorkspaceRegistry();
        const workspaceId = await registry.register(payload.workspaceRoot);
        const resolved = await registry.resolveWorkspace(workspaceId);
        workspace = resolved.workspace;
        console.log(`[Trigger.dev] Workspace registered and resolved: ${resolved.root}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {
          success: false,
          stopReason: `Workspace registration failed: ${message}`,
          verificationPassed: false,
          completedSteps: 0,
          totalSteps: 0,
          filesModified: [],
          error: `Workspace registration failed: ${message}`,
        };
      }
    } else if (payload.workspaceId) {
      // Production mode with workspace ID: resolve workspace ID through registry or create isolated cloud workspace
      console.log(`[Trigger.dev] Workspace ID: ${payload.workspaceId}`);
      try {
        const registry = getWorkspaceRegistry();
        const resolved = await registry.resolveWorkspace(payload.workspaceId);
        workspace = resolved.workspace;
        console.log(`[Trigger.dev] Workspace resolved from registry: ${resolved.root}`);
      } catch (registryError) {
        // Initialize an isolated cloud workspace on the worker
        const sanitizedId = payload.workspaceId.replace(/[^a-zA-Z0-9_-]/g, "_");
        const cloudWorkspaceDir = path.join(os.tmpdir(), "achu-workspace", `ws-${sanitizedId}`);
        await fs.promises.mkdir(cloudWorkspaceDir, { recursive: true });
        workspace = new Workspace(cloudWorkspaceDir);
        console.log(`[Trigger.dev] Isolated cloud workspace initialized at: ${cloudWorkspaceDir}`);
      }
    } else if ((payload.files && payload.files.length > 0) || (payload.attachments && payload.attachments.length > 0)) {
      // Cloud task created from browser-uploaded project files or attachments
      const tmpDir = path.join(os.tmpdir(), "achu-workspace", `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      await fs.promises.mkdir(tmpDir, { recursive: true });
      workspace = new Workspace(tmpDir);
      console.log(`[Trigger.dev] File/attachment-based workspace initialized at: ${tmpDir}`);
    } else {
      // Should not happen due to schema refinement
      return {
        success: false,
        stopReason: "Either workspaceId, workspaceRoot, gitUrl, files, or attachments must be provided",
        verificationPassed: false,
        completedSteps: 0,
        totalSteps: 0,
        filesModified: [],
        error: "Either workspaceId, workspaceRoot, gitUrl, files, or attachments must be provided",
      };
    }

    // Save original environment variables
    const originalWorkspaceRoot = process.env.WORKSPACE_ROOT;
    const originalSessionId = process.env.SESSION_ID;
    const originalAchuSessionId = process.env.ACHU_SESSION_ID;
    const originalNvidiaApiKey = process.env.NVIDIA_API_KEY;
    const originalNvidiaBaseUrl = process.env.NVIDIA_BASE_URL;
    const originalNvidiaModel = process.env.NVIDIA_MODEL;

    // Set up environment for the agent
    process.env.WORKSPACE_ROOT = getWorkspaceRoot(workspace);
    process.env.SESSION_ID = payload.sessionId || `trigger-${Date.now()}`;
    process.env.ACHU_SESSION_ID = payload.sessionId || `trigger-${Date.now()}`;

    try {
      // Write any user-attached files into the workspace
      if (payload.files && payload.files.length > 0) {
        console.log(`[Trigger.dev] Writing ${payload.files.length} attached file(s) into workspace...`);
        for (const file of payload.files) {
          try {
            await workspace.write(file.path, file.content);
            console.log(`[Trigger.dev] Attached file written: ${file.path}`);
          } catch (fileErr) {
            throw new Error("Workspace restore failed. No agent actions were started.");
          }
        }
      }
      // Ensure model configuration is available to the agent (priority: payload > env vars)
      if (payload.nvidiaApiKey) process.env.NVIDIA_API_KEY = payload.nvidiaApiKey;
      else if (originalNvidiaApiKey) process.env.NVIDIA_API_KEY = originalNvidiaApiKey;
      if (payload.nvidiaBaseUrl) process.env.NVIDIA_BASE_URL = payload.nvidiaBaseUrl;
      else if (originalNvidiaBaseUrl) process.env.NVIDIA_BASE_URL = originalNvidiaBaseUrl;
      if (payload.nvidiaModel) process.env.NVIDIA_MODEL = payload.nvidiaModel;
      else if (originalNvidiaModel) process.env.NVIDIA_MODEL = originalNvidiaModel;

      // Import and run the agent
      const { runAgent } = await import("../agent.js");

      console.log("[Trigger.dev] Starting agent");
      console.log(`[Trigger.dev] Session ID: ${process.env.SESSION_ID}`);

      safeMetadataSet("step", 2);
      safeMetadataSet("stepName", "Planning and executing coding task");
      safeMetadataSet("progress", 30);

      // Run the agent - this will execute the full agent loop (or generate plan in Plan Mode)
      const result = await runAgent(payload.task, {
        cloudReview: true,
        siteImage: payload.siteImage,
        requestedVerification: payload.requestedVerification,
        maxSteps: payload.maxSteps,
        maxRecoveryAttempts: payload.maxRecoveryAttempts,
        attachments: payload.attachments,
        planOnly: payload.planOnly,
        approvedPlan: payload.approvedPlan,
        onPreview: html => {
          if (Buffer.byteLength(html,"utf8") <= 18000) safeMetadataSet("previewHtml",html);
        },
        onProgress: (stepNum, stepName, log) => {
          safeMetadataSet("step", stepNum);
          safeMetadataSet("stepName", stepName);
          if (log) {
            safeMetadataSet("latestLog", log);
          }
        },
      }) as AgentResult;

      console.log(`[Trigger.dev] Agent task completed`);

      safeMetadataSet("step", 5);
      safeMetadataSet("stepName", "Collecting generated artifacts");
      safeMetadataSet("progress", 90);

      let gitCommitted = false;
      let gitPushed = false;

      const finalResult = result ?? {
        success: false,
        stopReason: "Agent did not return a result",
        verificationPassed: false,
        completedSteps: 0,
        totalSteps: 0,
        filesModified: [],
        error: "Agent execution did not produce a result",
      };

      // Collect all modified/created project files from workspace root
      const rootPath = getWorkspaceRoot(workspace);

      // If project has a build script and dist/ does not exist, run build to generate production artifacts
      try {
        const pkgPath = path.join(rootPath, "package.json");
        if (!payload.planOnly && finalResult.success && fs.existsSync(pkgPath)) {
          const pkg = JSON.parse(await fs.promises.readFile(pkgPath, "utf8"));
          if (pkg.scripts?.build && !/^echo\s+[^;&|]+$/.test(pkg.scripts.build) && !fs.existsSync(path.join(rootPath, "dist"))) {
            console.log(`[Trigger.dev] Running project build script for production artifacts...`);
            const { runCommand } = await import("../tools/terminal.js");
            const build = await runCommand("npm run build", rootPath, 120000);
            if (build.exitCode !== 0) throw new Error("Build failed");
          }
        }
      } catch (buildErr) {
        finalResult.success = false;
        finalResult.verificationPassed = false;
        finalResult.stopReason = finalResult.error = "Project build failed. Review the build log and retry.";
      }

      // Ensure any SQLite WAL database is flushed and checkpointed before artifact collection
      try {
        const dbCandidate = path.join(rootPath, "data.db");
        if (fs.existsSync(dbCandidate)) {
          const { DatabaseSync } = await import("node:sqlite");
          const sdb = new DatabaseSync(dbCandidate);
          sdb.exec("PRAGMA wal_checkpoint(TRUNCATE);");
          sdb.close();
        }
      } catch {}

      const IGNORE_SCAN = new Set([".next", ".vercel", ".trigger", ".ssh", "node_modules", ".git", ".achu-sessions", ".turbo", ".cache", ".registry"]);
      const BINARY_SCAN_EXTS = new Set(["db", "sqlite", "sqlite3", "db-journal", "db-wal", "db-shm", "sqlite-wal", "sqlite-shm", "sqlite-journal", "bin", "exe", "iso", "tar", "zip", "wasm"]);
      const artifactsMap = new Map<string, string>();

      function isExportable(name: string) {
        return !/^(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.git-credentials|.*\.(?:pem|key|p12|pfx))$/i.test(name);
      }

      async function scanDirectory(dir: string, relPrefix = "") {
        try {
          const entries = await fs.promises.readdir(dir, { withFileTypes: true });
          for (const entry of entries) {
            if (IGNORE_SCAN.has(entry.name) || !isExportable(entry.name)) continue;
            const full = path.join(dir, entry.name);
            const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
            const ext = entry.name.split(".").pop()?.toLowerCase() || "";
            if (BINARY_SCAN_EXTS.has(ext)) continue;

            const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "gif", "webp", "ico", "bmp", "avif"]);
            if (entry.isDirectory()) {
              if (artifactsMap.size < 250) {
                await scanDirectory(full, rel);
              }
            } else if (entry.isFile()) {
              if (artifactsMap.size < 250) {
                try {
                  const stat = await fs.promises.stat(full);
                  if (stat.size < 2 * 1024 * 1024) {
                    if (IMAGE_EXTS.has(ext)) {
                      const buf = await fs.promises.readFile(full);
                      const mime = (ext === "jpg" || ext === "jpeg") ? "image/jpeg" : (ext === "png" ? "image/png" : (ext === "webp" ? "image/webp" : (ext === "gif" ? "image/gif" : `image/${ext}`)));
                      artifactsMap.set(rel.replace(/\\/g, "/"), `data:${mime};base64,${buf.toString("base64")}`);
                    } else {
                      const raw = await fs.promises.readFile(full, "utf8");
                      artifactsMap.set(rel.replace(/\\/g, "/"), raw.replace(/\0/g, ""));
                    }
                  }
                } catch {}
              }
            }
          }
        } catch {}
      }

      await scanDirectory(rootPath);

      // Also ensure any explicitly modified file is captured
      for (const filePath of finalResult.filesModified) {
        try {
          const normalized = filePath.replace(/\\/g, "/");
          if (normalized.split("/").some(part => !isExportable(part) || IGNORE_SCAN.has(part) || part === "..")) continue;
          if (!artifactsMap.has(normalized)) {
            const ext = filePath.split(".").pop()?.toLowerCase() || "";
            const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "gif", "webp", "ico", "bmp", "avif"]);
            if (IMAGE_EXTS.has(ext)) {
              const full = path.resolve(rootPath, filePath);
              const rel = path.relative(await fs.promises.realpath(rootPath), await fs.promises.realpath(full));
              if (!rel.startsWith("..") && !path.isAbsolute(rel) && (await fs.promises.stat(full)).size < 2 * 1024 * 1024) {
                const buf = await fs.promises.readFile(full);
                const mime = (ext === "jpg" || ext === "jpeg") ? "image/jpeg" : (ext === "png" ? "image/png" : (ext === "webp" ? "image/webp" : (ext === "gif" ? "image/gif" : `image/${ext}`)));
                artifactsMap.set(normalized, `data:${mime};base64,${buf.toString("base64")}`);
              }
            } else {
              const content = await workspace.read(filePath);
              artifactsMap.set(normalized, content);
            }
          }
        } catch {}
      }

      const artifacts: Array<{ path: string; content: string }> = Array.from(artifactsMap.entries()).map(([p, c]) => ({
        path: p,
        content: c,
      }));

      console.log(`[Trigger.dev] Artifact persistence confirmed: ${artifacts.length} artifact(s), files=${artifacts.slice(0, 20).map((a) => a.path).join(", ") || "<none>"}`);

      safeMetadataSet("step", 6);
      safeMetadataSet("stepName", finalResult.success ? "Finalizing" : "Stopped before completion");
      safeMetadataSet("progress", 100);

      // If using GitWorkspace, commit and push changes
      if (workspace instanceof GitWorkspace && payload.gitPushApproved && !payload.planOnly &&
          finalResult.success && finalResult.verificationPassed) {
        console.log(`[Trigger.dev] Committing and pushing changes...`);
        try {
          // Use sanitized URL for logging (gitUrl is guaranteed to be defined for GitWorkspace)
          const { sanitizedUrl } = validateGitUrl(payload.gitUrl!);
          const pushResult = await workspace.commitAndPush("Apply verified coding agent changes");
          gitCommitted = Boolean(pushResult.committed);
          gitPushed = Boolean(pushResult.pushed);
          if (pushResult.committed) {
            console.log(`[Trigger.dev] Changes pushed to ${sanitizedUrl}`);
          } else {
            console.log(`[Trigger.dev] No changes to commit, skipping push`);
          }
        } catch (pushError) {
          // Sanitize push error message - only redact credentials from URLs, not the entire error
          const errorMessage = String(pushError instanceof Error ? pushError.message : pushError);
          // Only redact if the error contains a URL with credentials
          const sanitizedError = errorMessage.replace(
            /https?:\/\/[^:@\s]+:[^:@\s]+@[^:\/\s]+/g,
            (match) => {
              try {
                return redactCredentials(match);
              } catch {
                return "[REDACTED]";
              }
            }
          );
          console.warn(`[Trigger.dev] Failed to push changes: ${sanitizedError}`);
          // Don't fail the task if push fails - the work was done locally
        }
      }
      if (workspace instanceof GitWorkspace) {
        await workspace.cleanup();
      } else {
        // Temporary file-based workspace cleanup
        try {
          const rootPath = getWorkspaceRoot(workspace);
          if (rootPath.includes("achu-workspace")) {
            await fs.promises.rm(rootPath, { recursive: true, force: true });
          }
        } catch {}
      }

      const terminalResult = {
        success: finalResult.success,
        stopReason: finalResult.stopReason ? sanitizeUserFacingError(finalResult.stopReason) : null,
        verificationPassed: finalResult.verificationPassed,
        completedSteps: finalResult.completedSteps,
        totalSteps: finalResult.totalSteps,
        filesModified: finalResult.filesModified,
        artifacts: artifacts.length > 0 ? artifacts : undefined,
        gitCommitted,
        gitPushed,
        error: finalResult.error ? sanitizeUserFacingError(finalResult.error) : undefined,
        qualityScore: finalResult.qualityAudit?.overallScore,
        principlesSummary: finalResult.principlesSummary,
        plan: finalResult.plan,
      };
      console.log(`[Trigger.dev] Terminal result persisted: ${JSON.stringify({ success: terminalResult.success, verificationPassed: terminalResult.verificationPassed, completedSteps: terminalResult.completedSteps, totalSteps: terminalResult.totalSteps, artifactCount: terminalResult.artifacts?.length ?? 0, error: terminalResult.error || null })}`);
      return terminalResult;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const sanitized = sanitizeUserFacingError(message);
      console.error("[Trigger.dev] Agent execution failed");

      const failedResult = {
        success: false,
        stopReason: sanitized,
        verificationPassed: false,
        completedSteps: 0,
        totalSteps: 0,
        filesModified: [],
        error: sanitized,
      };
      console.log(`[Trigger.dev] Terminal failure result persisted: ${JSON.stringify({ success: failedResult.success, error: failedResult.error })}`);
      return failedResult;
    } finally {
      // Restore environment
      if (originalWorkspaceRoot !== undefined) {
        process.env.WORKSPACE_ROOT = originalWorkspaceRoot;
      } else {
        delete process.env.WORKSPACE_ROOT;
      }
      if (originalSessionId !== undefined) {
        process.env.SESSION_ID = originalSessionId;
      } else {
        delete process.env.SESSION_ID;
      }
      if (originalAchuSessionId !== undefined) {
        process.env.ACHU_SESSION_ID = originalAchuSessionId;
      } else {
        delete process.env.ACHU_SESSION_ID;
      }
      if (originalNvidiaApiKey !== undefined) {
        process.env.NVIDIA_API_KEY = originalNvidiaApiKey;
      } else {
        delete process.env.NVIDIA_API_KEY;
      }
      if (originalNvidiaBaseUrl !== undefined) {
        process.env.NVIDIA_BASE_URL = originalNvidiaBaseUrl;
      } else {
        delete process.env.NVIDIA_BASE_URL;
      }
      if (originalNvidiaModel !== undefined) {
        process.env.NVIDIA_MODEL = originalNvidiaModel;
      } else {
        delete process.env.NVIDIA_MODEL;
      }
    }
  }

// Independent retries must never rerun the user's build.
export const finishAgentTask = schemaTask({
  id: "coding-agent-finish",
  schema: z.object({runId: z.string().startsWith("run_")}),
  retry: {maxAttempts: 8, minTimeoutInMs: 5000, maxTimeoutInMs: 120000, factor: 2},
  run: async ({runId}) => {
    const secret = process.env.DEPLOYMENT_SECRET?.trim();
    if (!secret) throw new Error("Orchestration unavailable");
    const res = await fetch("https://www.workswithachu.me/api/coding-agent/finish", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(25000),
      headers: {"content-type": "application/json", "x-orchestration-secret": secret},
      body: JSON.stringify({runId}),
    });
    if (res.status === 404) return {tracked:false};
    if (res.status !== 200 || !(await res.json()).ok) throw new Error("Completion pending: " + res.status);
    return {tracked:true};
  },
});

async function queueCompletion(runId: string) {
  await finishAgentTask.trigger({runId}, {delay: "5s", idempotencyKey: "finish-" + runId});
}

export const codingAgentTask = schemaTask({
  id: "coding-agent-run",
  schema: AgentTaskPayloadSchema,
  maxDuration: 1800, // 30 minutes max
  machine: "small-2x",
  retry: {
    maxAttempts: 2,
    minTimeoutInMs: 30000, // 30 seconds
    maxTimeoutInMs: 300000, // 5 minutes
    factor: 2,
  },
  onSuccess: async ({ctx}) => queueCompletion(ctx.run.id),
  onFailure: async ({ctx}) => queueCompletion(ctx.run.id),
  run: executeAgentTask,
});
