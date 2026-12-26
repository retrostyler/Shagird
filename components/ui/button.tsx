import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva,type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
const buttonVariants=cva('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#b66a43] disabled:pointer-events-none disabled:opacity-50',{variants:{variant:{default:'bg-[#d75c36] text-white hover:bg-[#c14c29]',secondary:'bg-[#e5ece0] text-[#365e43] hover:bg-[#dae5d5]',outline:'border border-[#d8ded3] bg-white hover:bg-[#edf2e9] text-[#365e43]',ghost:'hover:bg-[#e7ede2] text-[#365e43]'},size:{default:'h-11 px-4',sm:'h-9 px-3 text-xs',lg:'h-13 px-5',icon:'size-11'}},defaultVariants:{variant:'default',size:'default'}});
export function Button({className,variant,size,asChild=false,...props}:React.ComponentProps<'button'>&VariantProps<typeof buttonVariants>&{asChild?:boolean}){const Comp=asChild?Slot:'button';return <Comp className={cn(buttonVariants({variant,size,className}))} {...props}/>;}
