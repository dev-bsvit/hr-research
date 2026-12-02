'use client';
import {useEffect,useRef,useState} from 'react';
import {Answers,isAnswered,isVisible,Question,questions,Role,screens,validateRecord} from '@/lib/survey';

const INTRO:Record<Role,{title:string;time:string;points:string[]}> = {
 hr:{title:'Расскажи, как у тебя устроен найм',time:'15–20 минут',points:[
  'Хотим понять, где в найме больше всего ручной работы и потерь времени.',
  'Пиши как есть, можно коротко. Любой вопрос можно пропустить. Ответы видит только автор исследования.',
  'Не указывай имена и контакты кандидатов.',
 ]},
 ceo:{title:'Как ты принимаешь решения по кандидатам',time:'5–7 минут',points:[
  'Хотим понять, что мешает быстро рассматривать кандидатов и принимать решения.',
  'Три коротких шага, любой можно пропустить. Ответы видит только автор исследования.',
 ]},
};
const listOf=(v:unknown)=>Array.isArray(v)?v as string[]:[];

export default function Survey({role}:{role:Role}){
 const all=screens(role),qs=questions(role),key='research-v2-'+role,intro=INTRO[role];
 const [answers,setAnswers]=useState<Answers>({}),[step,setStep]=useState(0),[started,setStarted]=useState(false),[hasDraft,setHasDraft]=useState(false),[fromReview,setFromReview]=useState(false);
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState(''),[errorField,setErrorField]=useState(''),[saved,setSaved]=useState(''),[id,setId]=useState('');
 const title=useRef<HTMLHeadingElement>(null);

 useEffect(()=>{try{const d=JSON.parse(localStorage.getItem(key)||'null');if(d&&typeof d.answers==='object'&&d.answers&&!Array.isArray(d.answers)){setAnswers(d.answers);setStep(Math.max(0,Math.min(all.length,Number.isInteger(d.step)?d.step:0)));setId(typeof d.id==='string'?d.id:crypto.randomUUID());setHasDraft(Object.values(d.answers).some(isAnswered));}else setId(crypto.randomUUID());}catch{setId(crypto.randomUUID());}setReady(true);},[key,all.length]);
 useEffect(()=>{if(!ready||done||!started)return;try{localStorage.setItem(key,JSON.stringify({answers,step,id}));setSaved('Черновик сохранён');}catch{setSaved('Браузер не разрешает сохранить черновик');}},[answers,step,id,key,ready,done,started]);
 useEffect(()=>{if(!started)return;title.current?.focus();window.scrollTo({top:0,behavior:'instant'});},[step,started]);
 useEffect(()=>{if(errorField)document.getElementById(errorField)?.focus();},[errorField]);

 const screen=all[step],isReview=step>=all.length;
 const visibleQs=qs.filter(q=>isVisible(q,answers)),count=visibleQs.filter(q=>isAnswered(answers[q.id])).length;
 const update=(k:string,v:string|string[])=>{setAnswers(a=>({...a,[k]:v}));setError('');setErrorField('');};
 const toggle=(q:Question,option:string)=>{
  const sel=listOf(answers[q.id]);
  if(q.type==='single'){update(q.id,sel.includes(option)?[]:[option]);return;}
  if(sel.includes(option)){update(q.id,sel.filter(x=>x!==option));return;}
  if(q.exclusive?.includes(option)){update(q.id,[option]);return;}
  const rest=sel.filter(x=>!q.exclusive?.includes(x));
  if(q.max&&rest.length>=q.max)return;
  update(q.id,[...rest,option]);
 };
 const go=(s:number)=>{setError('');setErrorField('');setStep(s);};
 const next=()=>{
  const missing=screen.qs.find(q=>isVisible(q,answers)&&q.opts&&listOf(answers[q.id]).includes('Другое')&&!String(answers[q.id+'_extra']||'').trim());
  if(missing){setError('Уточни вариант «Другое» или сними его.');setErrorField(missing.id+'_extra');return;}
  if(fromReview){setFromReview(false);go(all.length);return;}
  go(step+1);
 };
 async function submit(){if(busy)return;setError('');let record;try{record=validateRecord({id,role,answers})}catch(e){setError((e as Error).message);return;}setBusy(true);try{const r=await fetch('/api/responses',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(record),signal:AbortSignal.timeout(25000)});const result=await r.json() as {ok?:boolean;error?:string};if(!r.ok||!result.ok)throw Error(result.error||'Ошибка сервера');setDone(true);try{localStorage.removeItem(key)}catch{}window.scrollTo(0,0);}catch(e){setError((e instanceof Error&&e.name==='TimeoutError'?'Сервер отвечает дольше обычного.':e instanceof Error?e.message:'Сеть недоступна.')+' Ответы остались в форме. Попробуй отправить ещё раз.');}finally{setBusy(false);}}
 const restart=()=>{try{localStorage.removeItem(key)}catch{}setAnswers({});setStep(0);setId(crypto.randomUUID());setHasDraft(false);setStarted(true);};

 if(!ready)return <main className="survey"><p role="status">Загружаем анкету…</p></main>;
 if(done)return <main className="success"><span className="success-mark" aria-hidden="true">✓</span><h1>Спасибо!</h1><p className="lead">Ответы сохранены.</p></main>;
 if(!started)return <main className="survey intro">
  <div className="survey-label">{role.toUpperCase()} · {all.length} {all.length<5?'шага':'шагов'} · {intro.time}</div>
  <h1>{intro.title}</h1>
  <ul className="intro-points">{intro.points.map(p=><li key={p}>{p}</li>)}</ul>
  {hasDraft?<div className="intro-actions"><button className="button" onClick={()=>setStarted(true)}>{step>=all.length?'Продолжить: проверка ответов':`Продолжить с шага ${step+1}`}</button><button className="button secondary" onClick={restart}>Начать заново</button></div>
  :<div className="intro-actions"><button className="button" onClick={()=>setStarted(true)}>Начать</button></div>}
 </main>;

 const renderQuestion=(q:Question,single:boolean)=>{
  const sel=listOf(answers[q.id]),full=!!q.max&&sel.length>=q.max;
  const label=single?null:<h2 className="field-title" id={q.id+'-title'}>{q.t}</h2>;
  const hint=!single&&q.hint?<p className="field-hint" id={q.id+'-hint'}>{q.hint}</p>:null;
  const labelledBy=single?'question-title':q.id+'-title',describedBy=single?(screen.hint?'question-hint':undefined):(q.hint?q.id+'-hint':undefined);
  if(q.type==='text'){const len=String(answers[q.id]||'').length;return <div className="field" key={q.id}>{label}{hint}<textarea id={q.id} className={single&&screen.qs.length===1?'':'compact'} aria-labelledby={labelledBy} aria-describedby={describedBy} maxLength={6000} placeholder={q.placeholder||'Твой ответ…'} value={typeof answers[q.id]==='string'?answers[q.id] as string:''} onChange={e=>update(q.id,e.target.value)}/>{len>5000&&<div className="input-meta"><span/><span>{len} / 6000</span></div>}</div>;}
  return <fieldset className="field" key={q.id} aria-labelledby={labelledBy} aria-describedby={describedBy}>{label}{hint}
   <p className="choice-hint">{q.type==='single'?'Выбери один вариант':q.max?`Выбери до ${q.max} вариантов · выбрано ${sel.length} из ${q.max}`:'Можно выбрать несколько вариантов'}</p>
   <div className="options">{q.opts!.map(option=>{const on=sel.includes(option),blocked=full&&!on&&!q.exclusive?.includes(option);return <label className={'option'+(on?' selected':'')+(blocked?' blocked':'')} key={option}><span>{option}</span><input type={q.type==='single'?'radio':'checkbox'} name={q.id} checked={on} disabled={blocked} onClick={q.type==='single'?()=>toggle(q,option):undefined} onChange={q.type==='single'?()=>{}:()=>toggle(q,option)}/></label>})}</div>
   {sel.includes('Другое')&&<label className={'other-label'+(errorField===q.id+'_extra'?' invalid':'')}>Уточни свой вариант<input id={q.id+'_extra'} type="text" maxLength={6000} aria-invalid={errorField===q.id+'_extra'} value={String(answers[q.id+'_extra']||'')} onChange={e=>update(q.id+'_extra',e.target.value)}/></label>}
  </fieldset>;
 };

 return <main className="survey"><div className="survey-label">{role.toUpperCase()}{!isReview&&<> · {screen.section}</>}</div><section className="survey-content">
  <div className="progress-meta"><span>{isReview?'Проверка перед отправкой':`Шаг ${step+1} из ${all.length}`}</span><span>{Math.round(step/all.length*100)}%</span></div>
  <progress max={all.length} value={step} aria-label="Прогресс анкеты"/>
  <form onSubmit={e=>{e.preventDefault();if(!isReview)next();else void submit();}} onKeyDown={e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();e.currentTarget.requestSubmit();}}}>
   <div key={step} className="question-enter">{!isReview?<>
    <h1 ref={title} tabIndex={-1} id="question-title">{screen.title}</h1>
    {screen.hint&&<p className="question-hint" id="question-hint">{screen.hint}</p>}
    {screen.qs.filter(q=>isVisible(q,answers)).map((q,i)=>renderQuestion(q,i===0&&q.t===screen.title))}
   </>:<>
    <h1 ref={title} tabIndex={-1}>Проверь ответы.</h1>
    <p className="question-hint">Заполнено {count} из {visibleQs.length}.{count>0&&count<visibleQs.length/2?' Пропущенные вопросы можно дополнить — нажми на любой из них.':''}</p>
    <div className="review">{visibleQs.map(x=>{const v=answers[x.id],extra=listOf(v).includes('Другое')&&answers[x.id+'_extra']?' · '+answers[x.id+'_extra']:'';return <button disabled={busy} type="button" key={x.id} className={isAnswered(v)?'':'skipped'} onClick={()=>{setFromReview(true);go(x.screen);}}><span><b>{x.t}</b><small>{Array.isArray(v)?v.join(', ')||'Пропущено':String(v||'Пропущено')}{extra}</small></span><span className="edit-label">{isAnswered(v)?'Изменить':'Ответить'}</span></button>})}</div>
   </>}</div>
   <p className={'error'+(error?' visible':'')} role="alert">{error}</p>
   {isReview&&count===0&&<p className="error visible">Ответь хотя бы на один вопрос, чтобы отправить анкету.</p>}
   <div className="form-actions">
    <button className="button secondary" disabled={busy} type="button" onClick={()=>{if(step===0){setStarted(false);return;}setFromReview(false);go(step-1);}}>Назад</button>
    <button className="button" type="submit" disabled={busy||(isReview&&count===0)}>{busy?'Сохраняем…':isReview?'Отправить':fromReview?'К проверке':'Далее'}</button>
   </div>
   <p className="save-state" role="status">{busy?'Отправляем ответы…':saved}<span className="kbd-hint"> · ⌘/Ctrl + Enter — дальше</span></p>
  </form></section></main>;
}
