import {generatedScenario} from '../core/seed.mjs';
import {optimize} from '../core/optimizer.mjs';
const now=Date.now();let wins=0,ties=0,losses=0,totalOptimized=0,totalBaseline=0,complete=0;
for(let seed=1;seed<=40;seed++){
 const scenario=generatedScenario(12,seed,now);
 const results=['first','nearest','scarcity','optimized'].map(mode=>optimize(scenario.requests,scenario.shelters,{mode,now}));
 const o=results.at(-1),b=results.slice(0,3).sort((a,b)=>b.metrics.urgentPeople-a.metrics.urgentPeople||b.metrics.people-a.metrics.people)[0];
 const a=o.metrics,c=b.metrics;const diff=a.urgentPeople-c.urgentPeople||a.people-c.people;
 if(diff>0)wins++;else if(diff===0)ties++;else losses++;
 totalOptimized+=a.people;totalBaseline+=c.people;if(o.searchComplete)complete++;
}
console.log(JSON.stringify({workloads:40,groupsEach:12,wins,ties,losses,totalOptimized,totalBaseline,exactSearchesCompleted:complete},null,2))
