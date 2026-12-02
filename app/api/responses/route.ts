import {getDb} from '@/db';
import {responses} from '@/db/schema';
import {isOwner} from '@/lib/owner';
import {validateRecord} from '@/lib/survey';
import {desc,eq} from 'drizzle-orm';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Недопустимый источник запроса.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Требуется JSON.'},415);
 try{const raw=await request.text();if(raw.length>150000)return json({error:'Анкета слишком большая.'},413);
 let r;try{r=validateRecord(JSON.parse(raw))}catch(e){return json({error:e instanceof Error?e.message:'Проверьте ответы.'},400)}
 await getDb().insert(responses).values({...r,created:new Date().toISOString(),answers:JSON.stringify(r.answers)}).onConflictDoNothing();
 return json({ok:true,id:r.id});
 }catch{return json({error:'Не удалось сохранить ответы. Попробуйте ещё раз.'},503)}
}
export async function GET(){try{if(!await isOwner())return json({error:'Результаты доступны только автору исследования.'},403);
 const rows=await getDb().select().from(responses).orderBy(desc(responses.created));return json({records:rows.map(r=>({...r,answers:JSON.parse(r.answers)}))});
 }catch{return json({error:'Не удалось загрузить результаты.'},503)}}
export async function DELETE(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Недопустимый источник.'},403);
 if(!await isOwner())return json({error:'Нет доступа.'},403);
 const id=new URL(request.url).searchParams.get('id');if(!id)return json({error:'Нужен ID анкеты.'},400);
 await getDb().delete(responses).where(eq(responses.id,id));return json({ok:true});
}
