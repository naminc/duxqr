'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export function Document({children,className}:{children:ReactNode;className:string}){
  const pathname=usePathname();
  const locale=pathname==='/vi'||pathname.startsWith('/vi/')?'vi':'en';
  return <html lang={locale} className={className}><body>{children}</body></html>;
}
