import {seed,generatedScenario} from '../core/seed.mjs';
import {optimize} from '../core/optimizer.mjs';
const now=Date.now();
for(const [name,s] of [['illustrative fixture',seed(now)],['20 groups (seed 42)',generatedScenario(20,42,now)],['60 groups (seed 42)',generatedScenario(60,42,now)],['20 groups (seed 123)',generatedScenario(20,123,now)]]){
 console.log('\n'+name);
 console.table(['first','nearest','scarcity','optimized'].map(mode=>{const a=optimize(s.requests,s.shelters,{now,mode});return {algorithm:mode,people:a.metrics.people+'/'+a.metrics.requested,urgent:a.metrics.urgentPeople,groups:a.metrics.groups,ms:a.runtimeMs,completed:a.searchComplete}}))
}
