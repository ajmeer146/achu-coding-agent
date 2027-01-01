import fs from "node:fs";

const workspaceRoot = "C:\\Users\\Achu146\\AppData\\Local\\Temp\\opencode\\audit-local-task";
const taskId = `local_audit_task_${Date.now()}`;
const taskPrompt = "Implement the missing 'multiply' function in src/calculator.js that multiplies two numbers, and run the test suite using 'node --test test/calculator.test.mjs' to verify all 3 tests pass.";

console.log(`=== Executing Local Coding Task Audit ===`);
console.log(`Task ID:        ${taskId}`);
console.log(`Workspace Root: ${workspaceRoot}`);
console.log(`Start Time:     ${new Date().toISOString()}`);

const submitRes = await fetch("http://127.0.0.1:3001/api/companion/tasks", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    task: taskPrompt,
    workspaceRoot,
    taskId,
  }),
});

const submitData = await submitRes.json();
console.log("Submission Status:", submitRes.status, JSON.stringify(submitData));

if (!submitData.ok) {
  console.error("Submission failed:", submitData.error);
  process.exit(1);
}

let lastLogLen = 0;
const pollInterval = 2000;
const timeoutMs = 300000; // 5 minutes max
const startTime = Date.now();

while (Date.now() - startTime < timeoutMs) {
  await new Promise((r) => setTimeout(r, pollInterval));
  try {
    const pollRes = await fetch(`http://127.0.0.1:3001/api/companion/tasks/${taskId}`);
    if (!pollRes.ok) continue;
    const { task } = await pollRes.json();

    if (task.output && task.output.length > lastLogLen) {
      process.stdout.write(task.output.slice(lastLogLen));
      lastLogLen = task.output.length;
    }

    if (task.status !== "RUNNING") {
      console.log(`\n=== Local Task Result: ${task.status} ===`);
      console.log(`Duration:     ${Math.round((Date.now() - startTime) / 1000)}s`);
      console.log(`Verification: ${task.verificationStatus}`);
      console.log(`Changed Files:${JSON.stringify(task.changedFiles)}`);
      console.log(`Error:        ${task.error || "none"}`);
      fs.writeFileSync("C:/Users/Achu146/AppData/Local/Temp/opencode/local-coding-audit.log", task.output || "");
      process.exit(task.status === "COMPLETED" ? 0 : 1);
    }
  } catch (err) {
    console.warn("Poll transient error:", err.message);
  }
}

console.error("Task timed out");
process.exit(1);
