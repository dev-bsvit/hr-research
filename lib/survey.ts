import source from './questions.json';
export type Role = 'hr' | 'ceo';
export type Answers = Record<string, string | string[]>;
export type Question = {id:string;t:string;opts:string[]|null;hint:string;section:string;type:'text'|'single'|'multi'};
export const questions = (role:Role):Question[] => source[role].flatMap(g=>g.qs.map(q=>({...q,section:g.title,type:!q.opts?'text':['screen','ack'].includes(q.id)?'single':'multi'} as Question)));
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
 else {if(!Array.isArray(v)||v.some(x=>typeof x!=='string'||!q.opts!.includes(x))||new Set(v).size!==v.length||(q.type==='single'&&v.length>1))throw Error('Проверьте выбранные варианты.');if(v.length)clean[q.id]=v;const extra=a[q.id+'_extra'];if(v.includes('Другое')){if(typeof extra!=='string'||!extra.trim()||extra.length>6000)throw Error('Уточните вариант «Другое».');clean[q.id+'_extra']=extra.trim();}}
 }
 if(!Object.keys(clean).length)throw Error('Ответьте хотя бы на один вопрос.');
 return {id:r.id,role:r.role as Role,answers:clean};
}
export function csv(rows:RecordRow[],role:Role){const qs=questions(role),cols=['id','role','created',...qs.flatMap(q=>q.opts?[q.id,q.id+'_extra']:[q.id])];const cell=(v:unknown)=>{let s=Array.isArray(v)?v.join('; '):String(v??'');if(/^\s*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};return '\ufeff'+[cols.map(cell).join(','),...rows.map(r=>cols.map(k=>cell(k==='id'?r.id:k==='role'?r.role:k==='created'?r.created:r.answers[k])).join(','))].join('\r\n');}
