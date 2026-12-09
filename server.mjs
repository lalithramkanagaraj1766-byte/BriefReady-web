import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyseProject } from './src/server/analysis.mjs';
import { ProjectStore, NotFoundError, ValidationError } from './src/server/store.mjs';
import { getTemplates } from './src/server/templates.mjs';

const ROOT=resolve(fileURLToPath(new URL('.',import.meta.url)));
const PUBLIC=resolve(ROOT,'public');
const PORT=Number(process.env.PORT||4000);
const store=new ProjectStore();
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const LANGS=new Set(['en','ta','hi']); const STATUSES=new Set(['draft','in_progress','completed']);

function send(res,status,payload,headers={}){const body=payload===null?'':JSON.stringify(payload);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});res.end(body);}
function readBody(req,max=300_000){return new Promise((resolveBody,reject)=>{let size=0;const chunks=[];req.on('data',c=>{size+=c.length;if(size>max){reject(Object.assign(new Error('Request body is too large.'),{status:413}));req.destroy();return;}chunks.push(c);});req.on('end',()=>{try{resolveBody(chunks.length?JSON.parse(Buffer.concat(chunks).toString('utf8')):{})}catch{reject(Object.assign(new Error('Request body must be valid JSON.'),{status:400}));}});req.on('error',reject);});}
function validateAnalysisBody(body){if(!body||typeof body!=='object'||Array.isArray(body))throw Object.assign(new Error('A JSON object is required.'),{status:400});if(typeof body.text!=='string'||!body.text.trim())throw Object.assign(new Error('Please enter a project description.'),{status:400});if(body.text.trim().length>20_000)throw Object.assign(new Error('Description must be 20,000 characters or fewer.'),{status:400});if(body.language!==undefined&&!LANGS.has(body.language))throw Object.assign(new Error('Language must be en, ta or hi.'),{status:400});if(body.answers!==undefined&&(!body.answers||typeof body.answers!=='object'||Array.isArray(body.answers)||Object.values(body.answers).some(v=>typeof v!=='string'||v.length>4000)))throw Object.assign(new Error('Answers must be strings of 4,000 characters or fewer.'),{status:400});if(body.rejectedFeatureIds!==undefined&&(!Array.isArray(body.rejectedFeatureIds)||body.rejectedFeatureIds.length>500||body.rejectedFeatureIds.some(x=>typeof x!=='string')))throw Object.assign(new Error('rejectedFeatureIds must be an array of feature IDs.'),{status:400});}
function validateProject(body){if(!body||typeof body!=='object'||Array.isArray(body))throw Object.assign(new Error('A project object is required.'),{status:400});if(typeof body.name!=='string'||!body.name.trim()||body.name.trim().length>120)throw Object.assign(new Error('Project name must contain 1 to 120 characters.'),{status:400});if(typeof body.description!=='string'||!body.description.trim()||body.description.trim().length>20_000)throw Object.assign(new Error('Project description is required and must be 20,000 characters or fewer.'),{status:400});if(!LANGS.has(body.language))throw Object.assign(new Error('Project language must be en, ta or hi.'),{status:400});if(!body.analysis||body.analysis.originalText?.trim()!==body.description.trim()||body.analysis.language!==body.language||!Array.isArray(body.analysis.items)||!Array.isArray(body.analysis.questions)||!body.analysis.brief)throw Object.assign(new Error('Project analysis must match its description and language.'),{status:400});if(body.status!==undefined&&!STATUSES.has(body.status))throw Object.assign(new Error('Invalid project status.'),{status:400});}
async function staticFile(req,res,url){let pathname=decodeURIComponent(url.pathname);if(pathname==='/')pathname='/index.html';const target=resolve(PUBLIC,`.${pathname}`);if(!target.startsWith(PUBLIC+sep)&&target!==PUBLIC)return false;try{const s=await stat(target);if(!s.isFile())return false;const data=await readFile(target);res.writeHead(200,{'Content-Type':MIME[extname(target)]||'application/octet-stream','Cache-Control':target.endsWith('index.html')?'no-cache':'public, max-age=3600'});res.end(data);return true;}catch{return false;}}

const server=createServer(async(req,res)=>{
  const origin=req.headers.origin;
  if(origin&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Methods','GET,POST,PATCH,DELETE,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
  if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
  const url=new URL(req.url||'/',`http://${req.headers.host||'localhost'}`);const path=url.pathname;
  try{
    if(path==='/api/health'&&req.method==='GET'){send(res,200,{ok:true,service:'briefready-api',version:'1.0.0'});return;}
    if(path==='/api/analyse'&&req.method==='POST'){const body=await readBody(req);validateAnalysisBody(body);send(res,200,analyseProject(body));return;}
    if(path==='/api/templates'&&req.method==='GET'){const language=url.searchParams.get('language')||'en';if(!LANGS.has(language)){send(res,400,{error:'Language must be en, ta or hi.'});return;}send(res,200,{language,templates:getTemplates(language)});return;}
    if(path==='/api/projects'&&req.method==='GET'){send(res,200,{projects:await store.list()});return;}
    if(path==='/api/projects'&&req.method==='POST'){const body=await readBody(req);validateProject(body);const project=await store.create(body);send(res,201,{project});return;}
    const projectMatch=path.match(/^\/api\/projects\/([\w-]+)$/);
    if(projectMatch){const id=projectMatch[1];
      if(req.method==='GET'){send(res,200,{project:await store.get(id)});return;}
      if(req.method==='PATCH'){const body=await readBody(req);const current=await store.get(id);const patch={...body};if(['description','language','analysis'].some(k=>k in patch)&&!['description','language','analysis'].every(k=>k in patch))throw Object.assign(new Error('Update description, language and analysis together.'),{status:400});validateProject({...current,...patch});send(res,200,{project:await store.update(id,patch)});return;}
      if(req.method==='DELETE'){await store.delete(id);res.writeHead(204);res.end();return;}
    }
    if(req.method==='GET'&&path.startsWith('/api/')){send(res,404,{error:'API endpoint not found.'});return;}
    if(req.method==='GET'&&await staticFile(req,res,url))return;
    send(res,404,{error:'Not found.'});
  }catch(error){const status=error.status|| (error instanceof NotFoundError?404:500);if(status>=500)console.error(error);send(res,status,{error:status>=500?'Something went wrong. Please try again.':error.message});}
});
server.listen(PORT,'0.0.0.0',()=>console.log(`BriefReady running at http://localhost:${PORT}`));
function shutdown(){server.close(()=>process.exit(0));setTimeout(()=>process.exit(1),5000).unref();}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
