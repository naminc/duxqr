import type { MetadataRoute } from 'next';
import { origin, route, slugs } from '../config/site';
export const dynamic='force-static';
export default function sitemap():MetadataRoute.Sitemap {
  return ['',...slugs].filter(slug=>slug!=='projects').flatMap(slug=> (['en','vi'] as const).map(locale=>({url:origin+route(locale,slug),alternates:{languages:{en:origin+route('en',slug),vi:origin+route('vi',slug),'x-default':origin+route('en',slug)}}})));
}
