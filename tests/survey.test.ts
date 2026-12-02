import {test} from 'node:test';
import assert from 'node:assert/strict';
import {questions,validateRecord,csv} from '../lib/survey';
const base={id:'a440e231-e552-45a2-a1a8-c9a7f21ea79f',role:'hr'};
test('original question counts and single/multi types',()=>{assert.equal(questions('hr').length,18);assert.equal(questions('ceo').length,3);assert.equal(questions('hr').find(q=>q.id==='screen')?.type,'single');assert.equal(questions('hr').find(q=>q.id==='tools')?.type,'multi')});
test('reject empty, wrong role, unknown questions and oversized text',()=>{for(const r of [{...base,answers:{}},{...base,answers:{flow:'  '}},{...base,role:'admin',answers:{flow:'x'}},{...base,answers:{invented:'x'}},{...base,answers:{flow:'x'.repeat(6001)}}])assert.throws(()=>validateRecord(r))});
test('single choice rejects multiple options and invalid options',()=>{assert.throws(()=>validateRecord({...base,answers:{screen:['Нет','Задаю вручную в переписке']}}));assert.throws(()=>validateRecord({...base,answers:{tools:['unknown']}}))});
test('other requires text and stale hidden text is discarded',()=>{assert.throws(()=>validateRecord({...base,answers:{tools:['Другое']}}));assert.deepEqual(validateRecord({...base,answers:{tools:['LinkedIn'],tools_extra:'stale'}}).answers,{tools:['LinkedIn']});assert.equal(validateRecord({...base,answers:{tools:['Другое'],tools_extra:' Мой инструмент '}}).answers.tools_extra,'Мой инструмент')});
test('CSV preserves multiline text and neutralizes spreadsheet formulas',()=>{const out=csv([{...base,role:'hr',created:'now',answers:{flow:'=HYPERLINK("test")\nline'}}],'hr');assert.ok(out.startsWith('\ufeff'));assert.ok(out.includes("'=HYPERLINK"));assert.ok(out.includes('""test""'));assert.ok(out.includes('\nline'))});
