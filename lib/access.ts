import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../app/chatgpt-auth";
export async function access(id:string){
 const user=await getChatGPTUser();
 if(!user)return null;
 const row=await env.DB!.prepare("SELECT s.* FROM studies s WHERE s.id=? AND (s.owner=? OR EXISTS(SELECT 1 FROM members m WHERE m.study=s.id AND m.email=?))").bind(id,user.userId,user.email.toLowerCase()).first<{id:string,owner:string,payload:string,revision:number}>();
 return row ? {user,row}:null;
}
