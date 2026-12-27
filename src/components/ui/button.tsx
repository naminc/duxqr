import { Slot } from '@radix-ui/react-slot';
import type { ComponentProps } from 'react';

export function Button({asChild=false,variant='ghost',className='',...props}:ComponentProps<'button'>&{asChild?:boolean;variant?:'primary'|'outline'|'ghost'|'subtle'}) {
  const Tag=asChild?Slot:'button';
  return <Tag className={'button button-'+variant+' '+className} {...props}/>;
}
