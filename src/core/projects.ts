import { z } from 'zod';
import { createStore } from 'zustand/vanilla';
import { defaultDesign,designSchema } from './design';
import { formats } from './browser';
import { kinds, registry, type Kind, type Values } from './registry';

const prefs=z.object({format:z.enum(formats),width:z.number().int().min(128).max(8192),height:z.number().int().min(128).max(8192),filename:z.string().max(100)}).strict();
export const projectSchema=z.object({
  version:z.literal(1),kind:z.enum(kinds as [Kind,...Kind[]]),values:z.record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/),z.string().max(12000)),
  design:designSchema,export:prefs
}).strict().refine(project=>Object.keys(project.values).length<=40);
export type Project=z.infer<typeof projectSchema>;
export function makeProject(kind:Kind='url',values?:Values):Project {
  return {version:1,kind,values:values??{...registry[kind].example},design:{...defaultDesign},export:{format:'png',width:1024,height:1024,filename:'duxqr-code'}};
}
export function importProject(raw:string) {
  if(raw.length>3_000_000) throw new Error('project-size');
  const parsed:unknown=JSON.parse(raw);
  // Version 1 is the first public portable format. Migrations belong here.
  return projectSchema.parse(parsed);
}
export const storageKey='duxqr-projects-v1';
export const favoritesKey='duxqr-favorites-v1';
const savedSchema=z.object({id:z.string().min(1).max(100),name:z.string().min(1).max(100),updated:z.number(),project:projectSchema});
export type Saved=z.infer<typeof savedSchema>;
export function savedProjects():Saved[] {
  try {
    const result=z.array(savedSchema).safeParse(JSON.parse(localStorage.getItem(storageKey)??'[]'));
    return result.success?result.data:[];
  } catch {return [];}
}
export function writeProjects(projects:Saved[]) {localStorage.setItem(storageKey,JSON.stringify(projects));}
export function readFavorites():string[] {
  try {return z.array(z.string()).parse(JSON.parse(localStorage.getItem(favoritesKey)??'[]'));} catch {return [];}
}
type Editor={past:Project[]; present:Project; future:Project[]; change:(project:Project,group?:string)=>void; undo:()=>void; redo:()=>void};
export function editor(initial:Project) {
  let lastGroup:string|undefined,lastTime=0;
  return createStore<Editor>(set=>({
    past:[],present:initial,future:[],
    change:(project,group)=>set(state=>{
      const now=Date.now(), merge=group&&group===lastGroup&&now-lastTime<550;
      lastTime=now;lastGroup=group;
      return {past:merge?state.past:[...state.past.slice(-39),state.present],present:project,future:[]};
    }),
    undo:()=>set(state=>{
      lastGroup=undefined;
      const past=state.past.at(-1);
      return past?{past:state.past.slice(0,-1),present:past,future:[state.present,...state.future]}:state;
    }),
    redo:()=>set(state=>{
      lastGroup=undefined;
      const [next,...future]=state.future;
      return next?{past:[...state.past,state.present],present:next,future}:state;
    })
  }));
}
