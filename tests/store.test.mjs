import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ProjectStore, NotFoundError } from '../src/server/store.mjs';
import { analyseProject } from '../src/server/analysis.mjs';

async function fixture(){const dir=await mkdtemp(join(tmpdir(),'briefready-'));return {dir,store:new ProjectStore(join(dir,'projects.json'))};}
function project(name='Demo'){const description='Build a website with login';return {name,description,language:'en',status:'draft',analysis:analyseProject({text:description,language:'en'})};}
test('creates, lists, updates and deletes a project',async()=>{const f=await fixture();try{const created=await f.store.create(project());assert.equal(created.name,'Demo');assert.equal((await f.store.list()).length,1);const updated=await f.store.update(created.id,{name:'Updated',status:'completed'});assert.equal(updated.name,'Updated');assert.equal(updated.status,'completed');await f.store.delete(created.id);assert.equal((await f.store.list()).length,0);}finally{await rm(f.dir,{recursive:true,force:true});}});
test('rejects a missing project',async()=>{const f=await fixture();try{await assert.rejects(f.store.get('missing'),NotFoundError);}finally{await rm(f.dir,{recursive:true,force:true});}});
test('serializes concurrent writes',async()=>{const f=await fixture();try{await Promise.all(Array.from({length:10},(_,i)=>f.store.create(project(`Project ${i}`))));assert.equal((await f.store.list()).length,10);}finally{await rm(f.dir,{recursive:true,force:true});}});
