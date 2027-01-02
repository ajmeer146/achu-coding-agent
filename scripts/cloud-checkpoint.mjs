// Build a credential-free Linux checkpoint. Only the compiled runtime and pinned
// dependency manifest go into the sandbox. Never upload .env or the working tree.
import {readFileSync,existsSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {unlinkSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {Sandbox} from "railway";

export async function checkpoint(name,base) {
 if(!/^achu-[a-z0-9-]+$/.test(name)||!process.env.RAILWAY_ENVIRONMENT_ID)throw Error("Supply the environment and a new checkpoint name");
 const opts={networkIsolation:"ISOLATED",destroyAfterIdleMinutes:4};
 const vm=base?await Sandbox.create(base,opts):await Sandbox.create(opts);
 const bundle=join(tmpdir(),randomUUID()+".tar.gz");
 async function run(cmd) {
   const result=await vm.exec(cmd,{timeoutSec:540});
   if(result.exitCode!==0) throw Error("Checkpoint step failed: "+result.exitCode+" "+result.stderr.slice(-450));
   console.log(result.stdout.slice(-128));
 }
 try{
   if(!base){
     await run("mkdir -p /opt/achu && id -u && command -v nft && command -v setpriv && node --version");
     for(const f of ["package.json","package-lock.json"])await vm.files.write("/opt/achu/"+f, readFileSync(f));
     await run("cd /opt/achu && npm ci --omit=dev --ignore-scripts --no-fund --no-audit && npm rebuild better-sqlite3 && node -e \"require('better-sqlite3')(':memory:').close()\"");
     await run("cd /opt/achu && PLAYWRIGHT_BROWSERS_PATH=/opt/browsers ./node_modules/.bin/playwright install --with-deps chromium --only-shell >/tmp/browser-install.log 2>&1 || { tail -c 400 /tmp/browser-install.log >&2; exit 1; }");
     await run('mkdir -p /opt/bin && cp -L "$(node -p process.execPath)" /opt/bin/node && cp -r "$(npm root -g)/npm" /opt/npm && ln -s /opt/npm/bin/npm-cli.js /opt/bin/npm && ln -s /opt/npm/bin/npx-cli.js /opt/bin/npx && chmod -R a+rX /opt/achu /opt/browsers /opt/bin /opt/npm');
     await run("id achu >/dev/null 2>&1 || useradd --create-home --shell /bin/bash achu");
     await run("cd /opt/achu && runuser -u achu -- env PATH=/opt/bin:/usr/local/bin:/usr/bin:/bin HOME=/home/achu PLAYWRIGHT_BROWSERS_PATH=/opt/browsers node -e \"require('playwright').chromium.launch().then(async browser=>{console.log(browser.version());await browser.close()})\"");
   }
   if(existsSync('dist/cloud/runner.js') && !name.startsWith('achu-base-')){
     execFileSync('tar',['-czf',bundle,'dist','scripts/cloud-start.sh']);
     await vm.files.write('/opt/achu/worker.tar.gz',readFileSync(bundle));
     await run('cd /opt/achu && tar -xzf worker.tar.gz && node --check dist/cloud/runner.js && chmod 755 scripts/cloud-start.sh');
   }
   const cp=await vm.checkpoint(name);
   console.log("Checkpoint saved",cp.key??name);
 }finally{
   if(existsSync(bundle))unlinkSync(bundle);
   await vm.destroy();
 }
}
