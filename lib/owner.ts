import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {getDb} from '@/db';
import {owner} from '@/db/schema';
import {eq} from 'drizzle-orm';
export async function isOwner(){
 const user=await getChatGPTUser();if(!user)return false;
 const db=getDb();let row=await db.select().from(owner).where(eq(owner.slot,'author')).get();
 if(!row){const expected=(env as unknown as {OWNER_EMAIL?:string}).OWNER_EMAIL;
 if(!expected||user.email.toLowerCase()!==expected.toLowerCase())return false;
 await db.insert(owner).values({slot:'author',userId:user.userId}).onConflictDoNothing();
 row=await db.select().from(owner).where(eq(owner.slot,'author')).get();}
 return row?.userId===user.userId;
}
