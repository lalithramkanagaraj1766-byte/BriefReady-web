import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBudget, parseDeadline } from '../src/server/parsers.mjs';

test('parses INR and lakh/crore budgets',()=>{
  assert.deepEqual(parseBudget('Budget ₹50,000').amount,50000);
  assert.equal(parseBudget('My budget is 2.5 lakh').amount,250000);
  assert.equal(parseBudget('Budget 1.2 crore').amount,12000000);
  assert.equal(parseBudget('Budget $2,000').currency,'USD');
});
test('does not mistake user counts for budgets',()=>{
  assert.equal(parseBudget('The app should support 5k users').amount,null);
});
test('parses Tamil and Hindi budget wording',()=>{
  assert.equal(parseBudget('பட்ஜெட் 50000 ரூபாய்').amount,50000);
  assert.equal(parseBudget('बजट 50000 रुपये').amount,50000);
});
test('parses relative deadlines using fixed reference dates',()=>{
  const ref=new Date(2026,11,9);
  assert.equal(parseDeadline('tomorrow',ref).date,'2026-12-10');
  assert.equal(parseDeadline('next Friday',ref).date,'2026-12-11');
  assert.equal(parseDeadline('நாளை',ref).date,'2026-12-10');
  assert.equal(parseDeadline('अगले शुक्रवार',ref).date,'2026-12-11');
});
test('parses Tamil and Hindi month dates',()=>{
  const ref=new Date(2026,11,9);
  assert.equal(parseDeadline('15 மார்ச் 2027',ref).date,'2027-03-15');
  assert.equal(parseDeadline('15 मार्च 2027',ref).date,'2027-03-15');
});
test('rejects invalid calendar dates',()=>{
  assert.equal(parseDeadline('31 February 2027',new Date(2026,11,9)).date,null);
});
