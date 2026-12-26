import type {Metadata} from 'next';
import './globals.css';
import './studio.css';
export const metadata:Metadata={title:'Shagird — Skills are earned. Not just watched.',description:'Your multilingual apprenticeship studio. Learn, do, show, explain.',icons:{icon:'/shagird-mark.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
