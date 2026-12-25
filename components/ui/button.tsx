import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva,type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
const buttonVariants=cva('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-green-700 disabled:pointer-events-none disabled:opacity-50',{variants:{variant:{default:'bg-[#1e5747] text-white hover:bg-[#194638]',secondary:'bg-[#e8eee4] text-[#245b4c] hover:bg-[#dce7da]',outline:'border border-[#d6d9ce] bg-white hover:bg-[#f4f5ef] text-[#245b4c]',ghost:'hover:bg-[#e7ebe2] text-[#245b4c]'},size:{default:'h-11 px-4',sm:'h-9 px-3 text-xs',lg:'h-13 px-5',icon:'size-11'}},defaultVariants:{variant:'default',size:'default'}});
export function Button({className,variant,size,asChild=false,...props}:React.ComponentProps<'button'>&VariantProps<typeof buttonVariants>&{asChild?:boolean}){const Comp=asChild?Slot:'button';return <Comp className={cn(buttonVariants({variant,size,className}))} {...props}/>;}
