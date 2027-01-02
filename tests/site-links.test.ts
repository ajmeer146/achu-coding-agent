import {test} from "node:test";
import assert from "node:assert/strict";
import {repairSiteLinks} from "../src/tools/site-links.js";

test("a fresh document gets working home navigation and no fake outbound destinations",()=>{
 const before='<header><a href="#" class="wordmark">Flour</a></header><section id="hero"></section><a href="#" aria-label="Instagram"><svg></svg></a><a href="mailto:team@domain.example">Message us</a>';
 const repaired=repairSiteLinks(before);
 assert.equal(repaired,'<header><a href="#hero" class="wordmark">Flour</a></header><section id="hero"></section>');
 assert.equal(repairSiteLinks(repaired),repaired);
});
test("working links and code stay intact, unresolved controls still reach verification",()=>{
 const html='<script>const a=\'<a href="#">Instagram</a>\'</script><a href="/home" class="logo">Home</a><a href="#">Order</a><a role="button" href="#">Home</a><a href="https://github.com">GitHub</a>';
 assert.equal(repairSiteLinks(html),html);
});
