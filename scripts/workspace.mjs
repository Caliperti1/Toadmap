/** Isolated local workspace provisioning. Secrets live only in ignored .workspaces files. */
import {mkdir,readFile,writeFile,open,rename,unlink} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {parseArgs} from 'node:util';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const {values,positionals}=parseArgs({allowPositionals:true,options:{id:{type:'string'},name:{type:'string'},description:{type:'string'},port:{type:'string'},file:{type:'string'},help:{type:'boolean'}}});
const command=positionals[0];
if(values.help || !command) {
  console.log('Usage: npm run workspace -- <init|start|status|stop|backup|restore> --id <slug>\ninit: --name "Actual product" [--description "Planning"] [--port 4178]\nrestore: --file <private PostgreSQL dump> (only into an empty destination)\nNo command deletes a volume or resets records.');process.exit(0);
}
function fail(message){throw new Error(message);}
const id=values.id;
if(!id || !/^[a-z][a-z0-9-]{0,39}$/.test(id)) fail('Choose --id using 1–40 lowercase letters, digits or hyphens, beginning with a letter.');
const file=resolve(root,'.workspaces',id+'.json');
function validate(c) {
  if(c.format!==1 || c.id!==id || typeof c.name!=='string' || !c.name.trim() || c.name.length>100 || /[\r\n\0]/.test(c.name) || typeof c.description!=='string' || c.description.length>200 || /[\r\n\0]/.test(c.description) || !Number.isInteger(c.port) || c.port<1024 || c.port>65535 || !/^[a-f0-9]{64}$/.test(c.password)) fail('Invalid workspace configuration. Restore its original private configuration file.');
  return c;
}
async function run(c,extra,{capture=false,input,output}={}) {
  const env={...process.env,COMPOSE_PROJECT_NAME:'toadmap-work-'+id,TOADMAP_DB_PASSWORD:c.password,TOADMAP_WORKSPACE_NAME:c.name,TOADMAP_WORKSPACE_DESCRIPTION:c.description,TOADMAP_PORT:String(c.port)};
  return new Promise((resolve,reject)=>{
    const child=spawn('docker',['compose','-f','compose.workspace.yaml',...extra],{cwd:root,env,shell:false,stdio:[input??'ignore',capture?'pipe':output??'inherit','inherit']});
    let result='';if(capture)child.stdout.on('data',chunk=>{result+=chunk;});
    child.on('error',reject);child.on('exit',code=>code===0?resolve(result):reject(new Error(`Docker Compose exited with status ${code}. No volume was deleted; retain the configuration file and inspect the error above.`)));
  });
}
try {
  if(command==='init') {
    const c=validate({format:1,id,name:(values.name||'').trim(),description:values.description??'Product planning',port:Number(values.port||4178),password:randomBytes(32).toString('hex')});
    await mkdir(resolve(root,'.workspaces'),{recursive:true,mode:0o700});
    await writeFile(file,JSON.stringify(c,null,2)+'\n',{flag:'wx',mode:0o600});
    console.log(`Configured ${id}. Private configuration: .workspaces/${id}.json\nNext: npm run workspace -- start --id ${id}\nKeep this configuration: it contains the database password. Do not commit it.`);
  } else {
    const c=validate(JSON.parse(await readFile(file,'utf8')));
    if(command==='start') {await run(c,['up','--build','-d','--wait']);console.log(`Open http://localhost:${c.port}`);}
    else if(command==='status') await run(c,['ps']);
    else if(command==='stop') await run(c,['down']);
    else if(command==='backup') {
      await mkdir(resolve(root,'backups'),{recursive:true,mode:0o700});
      const target=resolve(root,'backups',`${id}-${new Date().toISOString().replace(/[:.]/g,'-')}.dump`), partial=target+'.partial';
      const handle=await open(partial,'wx',0o600);
      try {await run(c,['exec','-T','db','pg_dump','-U','roadmap','-d','roadmap','--format=custom'],{output:handle.fd});await handle.close();await rename(partial,target);console.log('Private backup: '+target);}
      catch(e){await handle.close();await unlink(partial).catch(()=>{});throw e;}
    } else if(command==='restore') {
      if(!values.file) fail('Supply --file with a private database backup.');
      const handle=await open(resolve(values.file),'r');
      try {
        await run(c,['up','-d','--wait','db']);
        const count=await run(c,['exec','-T','db','psql','-U','roadmap','-d','roadmap','-Atc',"SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'"],{capture:true});
        if(count.trim()!=='0') fail('Restore refused: destination already contains tables. Choose a new workspace ID; no data was overwritten.');
        await run(c,['exec','-T','db','pg_restore','--no-owner','--no-privileges','--single-transaction','-U','roadmap','-d','roadmap'],{input:handle.fd});
        console.log(`Restored into ${id}. Start with the product name stored in the backup: npm run workspace -- start --id ${id}`);
      } finally {await handle.close();}
    } else fail('Unknown command. Use --help.');
  }
} catch(e) {console.error(e instanceof SyntaxError?'Workspace configuration is not valid JSON. Restore its original private file.':e.code==='EEXIST'?'Workspace configuration already exists. Reuse it; do not overwrite its password.':e.code==='ENOENT'?'Required file or Docker executable is missing. Run init first and verify Docker is installed.':e.message);process.exitCode=1;}
