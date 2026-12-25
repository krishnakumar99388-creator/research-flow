import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../chatgpt-auth";
import {access} from "../../../lib/access";
import {gateMessage} from "../../../lib/originality";
import {z} from "zod";
const cue=z.object({id:z.string(),start:z.number().nonnegative(),end:z.number().positive(),text:z.string(),translation:z.string(),note:z.string()}).refine(c=>c.end>c.start);
const content=z.object({title:z.string().trim().min(1).max(160),method:z.enum(["Mixed methods","Quantitative","Qualitative"]),stage:z.enum(["Planning","Recruitment","Collection","Analysis","Writing","Complete"]),objective:z.string(),target:z.number().int().positive(),people:z.array(z.object({id:z.string(),code:z.string(),role:z.string(),status:z.string()})),entries:z.array(z.object({id:z.string(),date:z.string(),kind:z.string(),title:z.string(),text:z.string(),code:z.string().optional(),key:z.string().optional(),originalText:z.string().optional(),filename:z.string().optional(),mime:z.string().optional(),sourceLang:z.string().optional(),targetLang:z.string().optional(),cues:z.array(cue).max(1500).optional()})),values:z.string(),effects:z.string(),draft:z.string()});
const mutation=z.discriminatedUnion("action",[
 z.object({action:z.literal("create"),data:content}),
 z.object({action:z.literal("save"),id:z.string().uuid(),revision:z.number().int().positive(),data:content}),
 z.object({action:z.literal("share"),id:z.string().uuid(),email:z.string().email()})
]);
export const dynamic="force-dynamic";
export async function GET(){
 const u=await getChatGPTUser();if(!u)return new Response("Sign in required",{status:401});
 const db=env.DB!;
 const {results}=await db.prepare("SELECT * FROM studies s WHERE owner=? OR EXISTS(SELECT 1 FROM members m WHERE m.study=s.id AND m.email=?) ORDER BY s.rowid DESC").bind(u.userId,u.email.toLowerCase()).all<any>();
 return Response.json({studies:results.map(r=>({...JSON.parse(r.payload),id:r.id,revision:r.revision,owned:r.owner===u.userId})),name:u.displayName},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(req:Request){
 if(req.headers.get("sec-fetch-site")==="cross-site")return new Response("Cross-site write denied",{status:403});
 const u=await getChatGPTUser();if(!u)return new Response("Sign in required",{status:401});
 const parsed=mutation.safeParse(await req.json().catch(()=>null));if(!parsed.success)return new Response("Invalid study fields. Review the title and recruitment target.",{status:400});const b=parsed.data;const db=env.DB!;
 if(b.action==="create"){const blocked=gateMessage(b.data);if(blocked)return new Response(blocked,{status:422});const id=crypto.randomUUID();const payload=JSON.stringify(b.data);if(payload.length>700000)return new Response("Study exceeds the record limit",{status:413});
 await db.prepare("INSERT INTO studies VALUES (?,?,?,1)").bind(id,u.userId,payload).run();return Response.json({id,revision:1});}
 const a=await access(b.id);if(!a)return new Response("Access denied",{status:403});
 if(b.action==="share"){if(a.row.owner!==u.userId)return new Response("Owner access required",{status:403});
 const email=String(b.email).trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return new Response("Enter a valid email",{status:400});
 await db.prepare("INSERT OR IGNORE INTO members VALUES (?,?,?)").bind(b.id+":"+email,b.id,email).run();return Response.json({ok:true});}
 if(b.action!=="save")return new Response("Unknown action",{status:400});
 const data=JSON.stringify(b.data);if(data.length>700000)return new Response("Study exceeds the record limit",{status:413});
 const blocked=gateMessage(b.data,JSON.parse(a.row.payload).stage);if(blocked)return new Response(blocked,{status:422});
 const res=await db.prepare("UPDATE studies SET payload=?,revision=revision+1 WHERE id=? AND revision=?").bind(data,b.id,b.revision).run();
 return res.meta.changes?Response.json({revision:b.revision+1}):new Response("A collaborator updated this study. Reload before saving.",{status:409});
}
