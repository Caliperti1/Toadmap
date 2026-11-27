/** Workspace identity is persisted alongside the singleton workspace, not on business records. */
import {z} from 'zod';
import {roadmapCategories} from './categories';
import type {State} from './model';
export const workspaceInfoSchema=z.object({
  name:z.string().trim().min(1).max(100),
  description:z.string().trim().max(200),
  mode:z.enum(['demo','empty']),
}).strict();
export type WorkspaceInfo=z.infer<typeof workspaceInfoSchema>;
export const demoWorkspace:WorkspaceInfo={name:'Kestrel',description:'Controller program',mode:'demo'};
export function bootstrapWorkspace(env:Record<string,string|undefined>):WorkspaceInfo {
  const mode=env.TOADMAP_BOOTSTRAP || 'demo';
  return workspaceInfoSchema.parse({mode,name:env.TOADMAP_WORKSPACE_NAME || (mode==='demo'?demoWorkspace.name:''),description:env.TOADMAP_WORKSPACE_DESCRIPTION ?? (mode==='demo'?demoWorkspace.description:'Product planning')});
}
/** Configuration is initialization-only. Never relabel/reset an existing database on startup. */
export function verifyWorkspaceIdentity(info:WorkspaceInfo,env:Record<string,string|undefined>) {
  if(env.TOADMAP_BOOTSTRAP && env.TOADMAP_BOOTSTRAP!==info.mode) throw new Error('Workspace bootstrap mode differs from this database. Use its original configuration or provision a separate database.');
  if(env.TOADMAP_WORKSPACE_NAME && env.TOADMAP_WORKSPACE_NAME.trim()!==info.name) throw new Error('Workspace name differs from this database. Bootstrap names do not rename existing workspaces.');
}
export function emptyWorkspace(info:WorkspaceInfo):State {
  return {schemaVersion:3,version:1,workspace:workspaceInfoSchema.parse(info),events:[],items:roadmapCategories.map(c=>({id:c.id,kind:'category',title:c.title,notes:'',data:{}}))};
}
