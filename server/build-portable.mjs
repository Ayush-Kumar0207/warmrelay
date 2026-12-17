import {readFile,writeFile} from 'node:fs/promises';
let html=await readFile('web/index.html','utf8'),css=await readFile('web/style.css','utf8');
let script='';
for(const p of ['core/optimizer.mjs','core/seed.mjs','core/domain.mjs','web/app.mjs']){
 let s=await readFile(p,'utf8');
 s=s.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
 script+='\n/* '+p+' */\n'+s;
}
html=html.replace('<link rel="stylesheet" href="/style.css">','<style>'+css+'</style>').replace('<script type="module" src="/app.mjs"></script>','<script type="module">'+script.replace(/<\/script/gi,'<\\/script')+'</script>');
await writeFile('../WarmRelay_Interactive_Demo.html',html);console.log('Portable synthetic demo generated');
