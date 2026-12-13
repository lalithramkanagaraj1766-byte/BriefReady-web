import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ProjectStore, NotFoundError } from '../src/server/store.mjs';
const analysis={originalText:'A small website',language:'en',items:[],questions:[],brief:{goal:'Website'},checklist:[]};

test('workspace scope isolates projects and lifecycle records versions',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'briefready-life-'));
 try{const store=new ProjectStore(join(dir,'projects.json'));const a={workspaceId:'workspace-a',userId:'user-a'},b={workspaceId:'workspace-b',userId:'user-b'};
   const p=await store.create({name:'A project',description:'A small website',language:'en',status:'draft',analysis},a);
   assert.equal((await store.list(a)).length,1);assert.equal((await store.list(b)).length,0);
   await assert.rejects(()=>store.get(p.id,b),NotFoundError);
   const review=await store.submitReview(p.id,a);assert.equal(review.reviewStatus,'in_review');
   const approved=await store.approve(p.id,true,'Looks good',a);assert.equal(approved.reviewStatus,'approved');assert.equal(approved.approvals.length,1);
   assert.ok((await store.versions(p.id,a)).length>=3);
   const share=await store.createShare(p.id,24,a);const publicData=await store.publicShare(share.token);assert.equal(publicData.project.name,'A project');
 }finally{await rm(dir,{recursive:true,force:true});}
});
