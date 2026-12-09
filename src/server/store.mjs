import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

export class NotFoundError extends Error { constructor(message='Project not found'){super(message);this.name='NotFoundError';} }
export class ValidationError extends Error { constructor(message){super(message);this.name='ValidationError';} }

export class ProjectStore {
  #file; #queue=Promise.resolve();
  constructor(file=process.env.DATA_FILE||'./data/projects.json'){this.#file=resolve(file);}
  async #exclusive(fn){const task=this.#queue.then(fn,fn);this.#queue=task.then(()=>undefined,()=>undefined);return task;}
  async #read(){
    try{const raw=await readFile(this.#file,'utf8');const data=JSON.parse(raw);if(!Array.isArray(data))throw new Error('Project data must be a JSON array.');return data;}
    catch(e){if(e.code==='ENOENT')return [];throw new Error(`Unable to read project data: ${e.message}`);}
  }
  async #write(data){
    await mkdir(dirname(this.#file),{recursive:true});
    const temp=`${this.#file}.${randomUUID()}.tmp`;
    try{await writeFile(temp,JSON.stringify(data,null,2)+'\n',{encoding:'utf8',flag:'wx'});await rename(temp,this.#file);}
    catch(e){throw new Error(`Unable to persist projects: ${e.message}`);}
  }
  async list(){return this.#exclusive(async()=>{const rows=await this.#read();return rows.sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt));});}
  async get(id){return this.#exclusive(async()=>{const item=(await this.#read()).find(p=>p.id===id);if(!item)throw new NotFoundError();return item;});}
  async create(input){return this.#exclusive(async()=>{const rows=await this.#read();const now=new Date().toISOString();const item={id:randomUUID(),name:input.name.trim(),description:input.description.trim(),language:input.language,status:input.status||'draft',analysis:input.analysis,createdAt:now,updatedAt:now};rows.push(item);await this.#write(rows);return item;});}
  async update(id,patch){return this.#exclusive(async()=>{const rows=await this.#read();const at=rows.findIndex(p=>p.id===id);if(at<0)throw new NotFoundError();const current=rows[at];const updated={...current,...patch,id:current.id,createdAt:current.createdAt,updatedAt:new Date().toISOString()};rows[at]=updated;await this.#write(rows);return updated;});}
  async delete(id){return this.#exclusive(async()=>{const rows=await this.#read();const next=rows.filter(p=>p.id!==id);if(next.length===rows.length)throw new NotFoundError();await this.#write(next);});}
}
