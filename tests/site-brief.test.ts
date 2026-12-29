import {test} from "node:test";
import assert from "node:assert/strict";
import {generateDesignSpec, isUITask, shortSiteBrief, visualConcept} from "../src/tools/design-planner.js";
import {buildInitialSystemPrompt, executeTool} from "../src/agent.js";
import path from "node:path";
import {composeShop, shopBrief} from "../src/tools/shop.js";
import {chromium} from "playwright";

test("simple shop route stays scoped and survives model timeout",async()=>{
  assert.equal(shopBrief("Build a plant shop website with checkout"),null);
  assert.equal(shopBrief("Edit my existing coffee website"),null);
  const browser=await chromium.launch();
  try {
    for(const request of ["Coffee shop website","Plant shop website","Build an artisan ice cream shop website called Rose"]){
      const brief=shopBrief(request);
      assert.ok(brief);
      const files=await composeShop({chat:{completions:{create:async()=>{throw Error("timeout")}}}} as any,"fixture",brief);
      const p=await browser.newPage();
      await p.route("**/*",route=>route.abort());
      await p.setContent(files["index.html"]);
      await p.addStyleTag({content:files["styles.css"]});
      await p.addScriptTag({content:files["script.js"]});
      for(const width of [320,390,768,1280]){
        await p.setViewportSize({width,height:800});
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      }
      const name=await p.locator("#catalog button").nth(1).innerText();
      await p.locator("input").fill(name);
      assert.equal(await p.locator("figcaption").innerText(),name);
      await p.locator("#add").click();
      await p.locator("#cart").click();
      assert.equal(await p.locator("#order").innerText(),name+" × 1");
      await p.locator("#clear").click();
      assert.equal(await p.locator("#order").innerText(),"Your cart is empty.");
      await p.close();
    }
  } finally {await browser.close()}
});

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
