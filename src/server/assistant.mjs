import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
export class AssistantStore {
  #file; #queue=Promise.resolve();
  constructor(file=process.env.ASSISTANT_FILE||'./data/assistant.json'){this.#file=resolve(file);}
  async #run(fn){const p=this.#queue.then(fn,fn);this.#queue=p.then(()=>undefined,()=>undefined);return p;}
  async #read(){try{const value=JSON.parse(await readFile(this.#file,'utf8'));return Array.isArray(value)?value:[];}catch(e){if(e.code==='ENOENT')return [];throw e;}}
  async #write(data){await mkdir(dirname(this.#file),{recursive:true});const tmp=`${this.#file}.${randomUUID()}.tmp`;await writeFile(tmp,JSON.stringify(data,null,2)+'\n',{flag:'wx'});await rename(tmp,this.#file);}
  async list(userId,workspaceId){return this.#run(async()=>{const rows=await this.#read();return rows.filter(x=>x.userId===userId&&x.workspaceId===workspaceId).slice(-100).map(({userId,workspaceId,...x})=>x);});}
  async append(userId,workspaceId,entry){return this.#run(async()=>{const rows=await this.#read();rows.push({id:randomUUID(),userId,workspaceId,role:entry.role,content:String(entry.content).slice(0,6000),createdAt:new Date().toISOString()});const kept=rows.filter(x=>x.userId===userId&&x.workspaceId===workspaceId).slice(-100);const others=rows.filter(x=>!(x.userId===userId&&x.workspaceId===workspaceId));await this.#write([...others,...kept]);return kept.slice(-1)[0];});}
  async clear(userId,workspaceId){return this.#run(async()=>{const rows=await this.#read();await this.#write(rows.filter(x=>!(x.userId===userId&&x.workspaceId===workspaceId)));});}
}
