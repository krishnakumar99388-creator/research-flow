import {env} from "cloudflare:workers";
import {access} from "../../../lib/access";
export async function POST(req:Request){
 if(req.headers.get("sec-fetch-site")==="cross-site")return new Response("Cross-site write denied",{status:403});
 const id=new URL(req.url).searchParams.get("study")||"";if(!await access(id))return new Response("Access denied",{status:403});
 const data=await req.blob();if(data.size>25*1024*1024)return new Response("25 MB limit",{status:413});
 const key=crypto.randomUUID();await env.BUCKET!.put(id+"/"+key,data.stream());return Response.json({key});
}
export async function GET(req:Request){
 const p=new URL(req.url).searchParams,id=p.get("study")||"",key=p.get("key")||"";if(!await access(id)||!/^[-\w]+$/.test(key))return new Response("Access denied",{status:403});
 const f=await env.BUCKET!.get(id+"/"+key);if(!f)return new Response("Missing file",{status:404});
 const name=(p.get("name")||"attachment").replace(/[^a-zA-Z0-9._ -]/g,"_");
 return new Response(f.body,{headers:{"Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="'+name+'"',"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
