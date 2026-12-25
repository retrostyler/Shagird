import type {ReactNode} from 'react';
export function Badge({children,cached=false}:{children:ReactNode;cached?:boolean}){return <span className={'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold '+(cached?'bg-amber-100 text-amber-900':'bg-[#e2ece1] text-[#245b4c]')}>{children}</span>;}
