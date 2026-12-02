import {getChatGPTUser,chatGPTSignInPath,chatGPTSignOutPath} from '../chatgpt-auth';
import {isOwner} from '@/lib/owner';
import Dashboard from './results';
export const dynamic='force-dynamic';
export default async function Page(){const user=await getChatGPTUser();if(!user)return <main className="gate"><h1>Результаты</h1><p>Войдите в аккаунт автора.</p><a className="button" href={chatGPTSignInPath('/dashboard')} target="_top">Войти через ChatGPT</a></main>;if(!await isOwner())return <main className="gate"><h1>Нет доступа к результатам</h1><p>Этот аккаунт не является автором исследования.</p><a className="button" href={chatGPTSignOutPath('/dashboard')} target="_top">Сменить аккаунт</a></main>;return <Dashboard/>}
