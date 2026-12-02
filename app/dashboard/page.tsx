import {getChatGPTUser,chatGPTSignInPath,chatGPTSignOutPath} from '../chatgpt-auth';
import {isOwner} from '@/lib/owner';
import Dashboard from './results';
export const dynamic='force-dynamic';
export default async function Page(){const user=await getChatGPTUser();if(!user)return <main className="gate"><div className="lock-icon" aria-hidden="true">⌑</div><span className="eyebrow">Личное пространство</span><h1>Результаты —<br/>только для автора.</h1><p>Войдите в аккаунт ChatGPT, с которого создано исследование.</p><a className="button" href={chatGPTSignInPath('/dashboard')} target="_top">Войти через ChatGPT</a><p className="hint">Респондентам вход не нужен.</p></main>;if(!await isOwner())return <main className="gate"><h1>Нет доступа к результатам</h1><p>Этот аккаунт не является автором исследования.</p><a className="button" href={chatGPTSignOutPath('/dashboard')} target="_top">Сменить аккаунт</a></main>;return <Dashboard/>}
