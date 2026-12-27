import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { Document } from '../components/document';
import './globals.css';

export const metadata:Metadata={icons:{icon:'/icons/icon-192.png',apple:'/icons/icon-192.png'}};

export default function Layout({children}:{children:React.ReactNode}) {
  return <Document className={GeistSans.variable}>{children}</Document>;
}
