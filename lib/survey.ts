import source from './questions.json';
export type Role = 'hr' | 'ceo';
export type Answers = Record<string, string | string[]>;
export type ShowIf = {id:string;not?:string[];in?:string[]};
export type Question = {id:string;t:string;opts:string[]|null;hint:string;placeholder:string;section:string;screen:number;type:'text'|'single'|'multi';max?:number;exclusive?:string[];showIf?:ShowIf};
export type Screen = {index:number;section:string;title:string;hint:string;qs:Question[]};
type RawQ = {id:string;t:string;type:string;opts?:string[];hint?:string;placeholder?:string;max?:number;exclusive?:string[];showIf?:ShowIf};
type RawScreen = {title?:string;hint?:string;qs:RawQ[]};
const data = source as unknown as Record<Role,{title:string;screens:RawScreen[]}[]>;

export const screens = (role:Role):Screen[] => data[role].flatMap(g=>g.screens.map(s=>({s,section:g.title}))).map(({s,section},index)=>({
 index,section,
 title:s.title ?? s.qs[0].t,
 hint:s.title ? (s.hint ?? '') : (s.qs[0].hint ?? ''),
 qs:s.qs.map(q=>({id:q.id,t:q.t,type:q.type as Question['type'],opts:q.opts ?? null,hint:q.hint ?? '',placeholder:q.placeholder ?? '',max:q.max,exclusive:q.exclusive,showIf:q.showIf,section,screen:index})),
}));
export const questions = (role:Role):Question[] => screens(role).flatMap(s=>s.qs);

/** Question is shown only when its condition on another answer holds. A condition on an unanswered question hides it. */
export function isVisible(q:Question, answers:Answers):boolean {
 if(!q.showIf)return true;
 const v=answers[q.showIf.id], picked=Array.isArray(v)?v:typeof v==='string'&&v?[v]:[];
 if(!picked.length)return false;
 if(q.showIf.in&&!picked.some(x=>q.showIf!.in!.includes(x)))return false;
 if(q.showIf.not&&picked.every(x=>q.showIf!.not!.includes(x)))return false;
 return true;
}
export const isAnswered = (v:unknown) => Array.isArray(v) ? v.length>0 : typeof v==='string' && v.trim().length>0;

export type RecordRow = {id:string;role:Role;created:string;answers:Answers};
export function validateRecord(input:unknown):{id:string;role:Role;answers:Answers} {
 if(!input || typeof input!=='object') throw Error('Некорректная анкета.');
 const r=input as Record<string,unknown>;
 if(typeof r.id!=='string'|| !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(r.id)||!['hr','ceo'].includes(String(r.role))) throw Error('Некорректная анкета.');
 if(!r.answers||typeof r.answers!=='object'||Array.isArray(r.answers)) throw Error('Некорректные ответы.');
 const a=r.answers as Answers, clean:Answers={};const qs=questions(r.role as Role);
 const allowed=new Set(qs.flatMap(q=>q.opts?[q.id,q.id+'_extra']:[q.id]));
 if(Object.keys(a).some(k=>!allowed.has(k)))throw Error('Неизвестный вопрос.');
 for(const q of qs){const v=a[q.id];if(v===undefined)continue;
 if(q.type==='text'){if(typeof v!=='string'||v.length>6000)throw Error('Ответ должен быть текстом до 6000 символов.');if(v.trim())clean[q.id]=v.trim();}
 else {if(!Array.isArray(v)||v.some(x=>typeof x!=='string'||!q.opts!.includes(x))||new Set(v).size!==v.length||(q.type==='single'&&v.length>1))throw Error('Проверьте выбранные варианты.');
  if(q.max&&v.length>q.max)throw Error(`Выбери не больше ${q.max} вариантов.`);
  if(q.exclusive&&v.length>1&&v.some(x=>q.exclusive!.includes(x)))throw Error('Проверьте выбранные варианты.');
  if(v.length)clean[q.id]=v;const extra=a[q.id+'_extra'];if(v.includes('Другое')){if(typeof extra!=='string'||!extra.trim()||extra.length>6000)throw Error('Уточни вариант «Другое».');clean[q.id+'_extra']=extra.trim();}}
 }
 // Drop answers to follow-up questions whose condition no longer holds (e.g. the respondent changed the parent answer).
 for(const q of qs)if(!isVisible(q,clean)){delete clean[q.id];delete clean[q.id+'_extra'];}
 if(!Object.keys(clean).length)throw Error('Ответь хотя бы на один вопрос.');
 return {id:r.id,role:r.role as Role,answers:clean};
}
export function csv(rows:RecordRow[],role:Role){const qs=questions(role),cols=['id','role','created',...qs.flatMap(q=>q.opts?[q.id,q.id+'_extra']:[q.id])];const cell=(v:unknown)=>{let s=Array.isArray(v)?v.join('; '):String(v??'');if(/^\s*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};return '﻿'+[cols.map(cell).join(','),...rows.map(r=>cols.map(k=>cell(k==='id'?r.id:k==='role'?r.role:k==='created'?r.created:r.answers[k])).join(','))].join('\r\n');}
