import {rm,mkdir,cp,readFile,writeFile} from 'node:fs/promises';
await rm('cloud-package',{recursive:true,force:true});await mkdir('cloud-package/server',{recursive:true});await cp('core','cloud-package/core',{recursive:true});await cp('server/lambda.mjs','cloud-package/server/lambda.mjs');await cp('server/cloud-handler.mjs','cloud-package/server/cloud-handler.mjs');await cp('server/dynamo-store.mjs','cloud-package/server/dynamo-store.mjs');await cp('package.json','cloud-package/package.json');
let tpl=await readFile('infra/template.yaml','utf8');tpl=tpl.replace('CodeUri: ../','CodeUri: cloud-package/');await writeFile('cloud-template.yaml',tpl);console.log('Staged deployable Lambda source and template');

// Separate local-only SAM package; no cloud endpoint or IAM credentials.
await rm('local-sam-package',{recursive:true,force:true});await cp('cloud-package','local-sam-package',{recursive:true});await rm('local-sam-package/server/lambda.mjs');await cp('server/sam-local.mjs','local-sam-package/server/sam-local.mjs');
let local=await readFile('infra/local-sam.yaml','utf8');await writeFile('local-sam-template.yaml',local.replace('CodeUri: ../','CodeUri: local-sam-package/'));console.log('Staged local-only SAM invocation');
