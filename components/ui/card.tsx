import * as React from 'react';
import {cn} from '../../lib/utils';
export function Card({className,...props}:React.ComponentProps<'div'>){return <div className={cn('rounded-2xl border border-[#ddded4] bg-[#fffdf8] shadow-sm',className)} {...props}/>;}
export function CardContent({className,...props}:React.ComponentProps<'div'>){return <div className={cn('p-5 sm:p-6',className)} {...props}/>;}
