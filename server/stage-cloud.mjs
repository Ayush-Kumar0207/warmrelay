import {rm,mkdir,cp,readFile,writeFile} from 'node:fs/promises';
await rm('cloud-package',{recursive:true,force:true});await mkdir('cloud-package/server',{recursive:true});await cp('core','cloud-package/core',{recursive:true});await cp('server/lambda.mjs','cloud-package/server/lambda.mjs');await cp('package.json','cloud-package/package.json');
let tpl=await readFile('infra/template.yaml','utf8');tpl=tpl.replace('CodeUri: ../','CodeUri: cloud-package/');await writeFile('cloud-template.yaml',tpl);console.log('Staged deployable Lambda source and template');
