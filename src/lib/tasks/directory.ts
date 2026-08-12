import type { PortalUser } from "./types";
let users:PortalUser[]=[];
export function setTaskDirectory(value:PortalUser[]){users=value}
export function userById(id:string|null|undefined){return users.find((user)=>user.id===id||user.alias_ids?.includes(id??""))}
