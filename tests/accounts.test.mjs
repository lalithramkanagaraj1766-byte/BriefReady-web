import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AccountStore } from '../src/server/accounts.mjs';

test('registration creates a personal workspace and owner session',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'briefready-auth-'));
  try{const accounts=new AccountStore(join(dir,'accounts.json'));const result=await accounts.register({name:'Asha Nair',email:'ASHA@example.com',password:'StrongPass123'});
    assert.equal(result.user.name,'Asha Nair');assert.equal(result.user.email,'asha@example.com');assert.equal(result.role,'owner');
    const session=await accounts.session(result.token);assert.equal(session.user.id,result.user.id);assert.equal(session.workspace.id,result.workspace.id);
    await accounts.logout(result.token);assert.equal(await accounts.session(result.token),null);
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('registration rejects duplicate emails and weak passwords',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'briefready-auth-'));
  try{const accounts=new AccountStore(join(dir,'accounts.json'));await accounts.register({name:'Test User',email:'test@example.com',password:'StrongPass123'});
    await assert.rejects(()=>accounts.register({name:'Test User',email:'TEST@example.com',password:'StrongPass123'}),/already exists/);
    await assert.rejects(()=>accounts.register({name:'Test User',email:'weak@example.com',password:'weak'}),/10 characters/);
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('invited users can switch into the shared workspace with the assigned role',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'briefready-multiws-'));
  try{const accounts=new AccountStore(join(dir,'accounts.json'));const owner=await accounts.register({name:'Workspace Owner',email:'owner@example.com',password:'OwnerPass1234'});const member=await accounts.register({name:'Workspace Member',email:'member@example.com',password:'MemberPass1234'});
    await accounts.invite({user:owner.user,workspace:owner.workspace,role:'owner'},member.user.email,'editor');
    const available=await accounts.workspaces(member.user.id);assert.equal(available.length,2);
    const switched=await accounts.switchWorkspace(member.token,member.user.id,owner.workspace.id);assert.equal(switched.role,'editor');
    const active=await accounts.session(member.token);assert.equal(active.workspace.id,owner.workspace.id);assert.equal(active.role,'editor');
  }finally{await rm(dir,{recursive:true,force:true});}
});
