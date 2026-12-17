export function seed(now=Date.now()){
 const shelter=(id,name,ordinary,accessible,x,y,eligibility='all')=>({id,name,ordinary,accessible,x,y,eligibility,open:true,updatedAt:now,reservedOrdinary:0,reservedAccessible:0,occupiedOrdinary:0,occupiedAccessible:0});
 const request=(id,label,size,accessible,x,y,priority='standard',offset=0)=>({id,label,size,accessible,x,y,eligible:true,priority,createdAt:now-offset,status:'waiting'});
 return {revision:0,synthetic:true,shelters:[shelter('S-A','North Haven',0,2,0,0),shelter('S-B','Community Rest House',2,0,3,0),shelter('S-C','Night Welcome Centre',1,0,5,0)],requests:[request('R-001','Family A',2,0,0.2,0,'standard',90000),request('R-002','Family B',2,2,0.4,0,'standard',60000),request('R-003','Attendant C',1,0,4.8,0,'standard',30000)],referrals:[],audits:[],operations:[]};
}
export function generatedScenario(count=20,seedValue=42,now=Date.now()){
 let value=seedValue>>>0;const rand=()=>{value=(Math.imul(1664525,value)+1013904223)>>>0;return value/4294967296};
 const state=seed(now);state.shelters=[];state.requests=[];
 for(let j=0;j<Math.max(3,Math.ceil(count/5));j++){state.shelters.push({id:'S-'+j,name:'Synthetic site '+(j+1),ordinary:Math.floor(rand()*9)+2,accessible:Math.floor(rand()*4),x:rand()*10,y:rand()*10,eligibility:'all',open:true,updatedAt:now,reservedOrdinary:0,reservedAccessible:0,occupiedOrdinary:0,occupiedAccessible:0})}
 for(let i=0;i<count;i++){const size=1+Math.floor(rand()*4);state.requests.push({id:'R-'+i,label:'Synthetic group '+(i+1),size,accessible:rand()<.25?1:0,x:rand()*10,y:rand()*10,eligible:true,priority:rand()<.2?'urgent':'standard',createdAt:now-i*1000,status:'waiting'})}
 return state;
}
