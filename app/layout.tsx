import type {Metadata} from 'next';
import './globals.css';
import './studio.css';
export const metadata:Metadata={title:'Shaagird — Learn something new',description:'Learn practical skills in your language.',icons:{icon:'/shagird-mark.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
