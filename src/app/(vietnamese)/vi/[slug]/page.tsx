import { notFound } from 'next/navigation';
import { metadata, SitePage } from '../../../../components/site-page';
import { slugs } from '../../../../config/site';
type Props={params:Promise<{slug:string}>};
export const dynamicParams=false;
export const generateStaticParams=()=>slugs.map(slug=>({slug}));
export async function generateMetadata({params}:Props){return metadata('vi',(await params).slug);}
export default async function Page({params}:Props){const {slug}=await params;if(!slugs.includes(slug))notFound();return <SitePage locale="vi" slug={slug}/>;}
