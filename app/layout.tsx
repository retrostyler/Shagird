import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'Shagird — Skills are earned. Not just watched.',description:'Your multilingual AI ustaad for practical skills. Learn, do, show, explain.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
