import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva,type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
const buttonVariants=cva('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#807096] disabled:pointer-events-none disabled:opacity-50',{variants:{variant:{default:'bg-[#34324e] text-white hover:bg-[#494562]',secondary:'bg-[#ebe7f0] text-[#504667] hover:bg-[#e2dce9]',outline:'border border-[#dcd7e2] bg-white hover:bg-[#f5f2f7] text-[#504667]',ghost:'hover:bg-[#ede9f2] text-[#504667]'},size:{default:'h-11 px-4',sm:'h-9 px-3 text-xs',lg:'h-13 px-5',icon:'size-11'}},defaultVariants:{variant:'default',size:'default'}});
export function Button({className,variant,size,asChild=false,...props}:React.ComponentProps<'button'>&VariantProps<typeof buttonVariants>&{asChild?:boolean}){const Comp=asChild?Slot:'button';return <Comp className={cn(buttonVariants({variant,size,className}))} {...props}/>;}
