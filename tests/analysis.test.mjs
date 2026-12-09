import test from 'node:test';
import assert from 'node:assert/strict';
import { analyseProject } from '../src/server/analysis.mjs';

test('returns the full analysis contract',()=>{
  const a=analyseProject({text:'Build a bakery website with login and payments.',language:'en'});
  assert.ok(a.id);
  assert.equal(a.originalText,'Build a bakery website with login and payments.');
  assert.equal(a.language,'en');
  assert.ok(Array.isArray(a.items));
  assert.ok(Array.isArray(a.questions));
  assert.ok(Array.isArray(a.checklist));
  assert.ok(a.brief['Project goal']);
});
test('isolates an excluded feature from a confirmed feature',()=>{
  const first=analyseProject({text:'I need login and payments, but no chat.',language:'en'});
  const login=first.items.find(x=>x.category==='features'&&x.quote?.toLowerCase()==='login');
  const payment=first.items.find(x=>x.category==='features'&&x.quote?.toLowerCase()==='payments');
  const chat=first.items.find(x=>x.category==='features'&&x.quote?.toLowerCase()==='chat');
  assert.equal(login?.label,'Confirmed');
  assert.equal(payment?.label,'Confirmed');
  assert.equal(chat?.label,'Rejected');
  const second=analyseProject({text:first.originalText,language:'en',rejectedFeatureIds:[login.id]});
  assert.equal(second.items.find(x=>x.id===login.id)?.label,'Rejected');
  assert.equal(second.brief.Features.includes('login'),false);
  assert.equal(second.brief.Features.includes('payments'),true);
});
test('marks tentative feature as unclear',()=>{
  const a=analyseProject({text:'Maybe include payment integration if possible.',language:'en'});
  const payment=a.items.find(x=>x.category==='features'&&/payment/i.test(x.quote||''));
  assert.equal(payment?.label,'Unclear');
});
test('reconciles question answers into the brief',()=>{
  const a=analyseProject({text:'Build a bakery website.',language:'en',answers:{'question-budget':'₹75,000'}});
  const q=a.questions.find(x=>x.category==='budget');
  assert.equal(q?.status,'answered');
  assert.equal(q?.answer,'₹75,000');
  assert.equal(a.brief.Budget,'₹75,000');
});
test('detects Tamil and Hindi feature keywords',()=>{
  const ta=analyseProject({text:'உள்நுழைவு மற்றும் கட்டணம் வேண்டும்.',language:'ta'});
  assert.ok(ta.items.some(x=>x.category==='features'&&x.quote==='உள்நுழைவு'));
  assert.ok(ta.items.some(x=>x.category==='features'&&x.quote==='கட்டணம்'));
  const hi=analyseProject({text:'लॉगिन और भुगतान चाहिए।',language:'hi'});
  assert.ok(hi.items.some(x=>x.category==='features'&&x.quote==='लॉगिन'));
  assert.ok(hi.items.some(x=>x.category==='features'&&x.quote==='भुगतान'));
});
test('stores all feature quotations as exact substrings of original text',()=>{
  const text='Build a portal with login, search and payments. Exclude chat.';
  const a=analyseProject({text,language:'en'});
  for(const item of a.items){
    if(item.quote){assert.equal(text.slice(item.charStart,item.charEnd),item.quote);}
    else {assert.equal(item.charStart,null);assert.equal(item.charEnd,null);}
  }
});
