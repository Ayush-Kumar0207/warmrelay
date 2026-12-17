import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});await cp('web','dist',{recursive:true});await cp('core','dist/core',{recursive:true});
const cfg={apiUrl:process.env.WARMRELAY_API_URL||'',region:process.env.WARMRELAY_REGION||'',clientId:process.env.WARMRELAY_CLIENT_ID||''};
await writeFile('dist/config.json',JSON.stringify(cfg));console.log('Built static site in dist/. Cloud configuration:',cfg.apiUrl?'present':'absent – browser demo only');
