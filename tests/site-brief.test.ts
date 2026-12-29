import {test} from "node:test";
import assert from "node:assert/strict";
import {generateDesignSpec, isUITask, shortSiteBrief, visualConcept} from "../src/tools/design-planner.js";
import {buildInitialSystemPrompt, executeTool} from "../src/agent.js";
import path from "node:path";

test("short requests use relevant artwork even with server verification notes",()=>{
  const task="Ice cream shop website pannu\n\nVerification suggestion within the requested scope only: check images and checkout";
  const spec=generateDesignSpec(task);
  assert.ok(isUITask(task));
  assert.equal(spec.direction,"playful_colorful");
  assert.deepEqual(spec.visualAssets,[]);
  assert.match(spec.expectedSections.join(" "),/flavour/);
  const prompt=buildInitialSystemPrompt(task,process.cwd(),null,null,undefined,spec);
  assert.match(prompt,/featured illustration/);
  assert.doesNotMatch(prompt,/hero-workspace\.jpg|headphones\.jpg/);
});

test("independent briefs vary and explicit imagery is respected",()=>{
  const specs=["Bakery website","Plant shop website","Gelato website"].map(generateDesignSpec);
  assert.equal(new Set(specs.map(s=>s.tokens.bgPrimary)).size,3);
  assert.equal(visualConcept("Build a bakery website using my photographs"),null);
  assert.equal(shortSiteBrief("Review my existing website"),false);
  assert.ok(isUITask("இணையதளம் உருவாக்கு"));
});

test("outside workspace write is rejected before tools execute",async()=>{
  const tool={id:"a",type:"function" as const,function:{name:"create_file",arguments:JSON.stringify({path:path.resolve("outside.txt"),content:"test"})}};
  const result=await executeTool({root:path.resolve("fixture")} as any,tool,{} as any);
  assert.match(result,/inside the current workspace/);
});
