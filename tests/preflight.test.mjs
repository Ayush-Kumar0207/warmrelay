import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const root=process.cwd();
function simulate(plan,quota='1000',samExit='0'){
 const d=mkdtempSync(join(tmpdir(),'warmrelay-preflight-'));
 try{
  for(const [name,src] of Object.entries({
   aws:`#!/bin/bash
printf '%s\n' "$*" >> "$TRACE"
case "$1 $2" in
'freetier get-account-plan-state') printf '%s\n' "$PLAN";;
'lambda get-account-settings') printf '%s\n' "$QUOTA";;
*) exit 87;;
esac`,
   sam:`#!/bin/bash
printf 'sam %s\n' "$*" >> "$TRACE"
exit "$SAM_EXIT"`
  }))writeFileSync(join(d,name),src,{mode:0o755});
  const trace=join(d,'trace'),tpl=join(d,'template.yaml');writeFileSync(trace,'');writeFileSync(tpl,'# mock template');
  const r=spawnSync('bash',[join(root,'ops/aws-preflight.sh')],{encoding:'utf8',env:{...process.env,PATH:d+':'+process.env.PATH,TRACE:trace,PLAN:JSON.stringify(plan),QUOTA:quota,SAM_EXIT:samExit,WARMRELAY_TEMPLATE:tpl}});
  return {status:r.status,output:r.stdout+r.stderr,trace:readFileSync(trace,'utf8')};
 }finally{rmSync(d,{recursive:true,force:true})}
}
const active={accountPlanType:'FREE',accountPlanStatus:'ACTIVE',accountPlanRemainingCredits:{amount:100,unit:'USD'}};
test('preflight refuses paid plan without invoking further services',()=>{const r=simulate({...active,accountPlanType:'PAID'});assert.notEqual(r.status,0);assert.match(r.output,/BLOCKED/);assert.doesNotMatch(r.trace,/lambda|sam/)});
test('preflight refuses unconfirmed or insufficient credits',()=>{for(const plan of [{},{...active,accountPlanRemainingCredits:{amount:4,unit:'USD'}}]){const r=simulate(plan);assert.notEqual(r.status,0);assert.doesNotMatch(r.trace,/lambda|sam/)}});
test('preflight refuses insufficient unreserved concurrency',()=>{const r=simulate(active,'10');assert.notEqual(r.status,0);assert.match(r.output,/below 105/);assert.doesNotMatch(r.trace,/sam/)});
test('preflight validates template only on verified free plan',()=>{const r=simulate(active);assert.equal(r.status,0);assert.match(r.trace,/sam validate --lint/);assert.match(r.output,/No AWS resources created/);assert.equal(r.trace.trim().split('\n').length,3)});
test('preflight fails closed if SAM validation fails',()=>{const r=simulate(active,'1000','1');assert.notEqual(r.status,0);assert.match(r.output,/Template validation failed/)});
