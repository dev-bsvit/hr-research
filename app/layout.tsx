import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'Recruiting Research — исследование найма',description:'Помогите понять, как устроен найм. Исследование опыта HR и руководителей.',robots:{index:false,follow:false},icons:{icon:'/favicon.svg'}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="ru"><body><header className="header"><a className="brand" href="/">recruiting research</a><a className="author-link" href="/dashboard">Результаты</a></header>{children}<footer>Не указывайте персональные данные кандидатов.</footer></body></html>}
