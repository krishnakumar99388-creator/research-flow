export const stages=["Planning","Recruitment","Collection","Analysis","Writing","Complete"];
export const methods=["Mixed methods","Quantitative","Qualitative"];
export type Entry={id:string,title:string,kind:string,text:string,date:string,key?:string,code?:string,originalText?:string,filename?:string,mime?:string,cues?:import("./captions").Cue[],sourceLang?:string,targetLang?:string};
export type Person={id:string,code:string,status:string,role:string};
export type Study={id:string,title:string,method:string,stage:string,objective:string,target:number,people:Person[],entries:Entry[],draft:string,values:string,effects:string,revision:number,owned:boolean,demo?:boolean};
export function blank(title:string,method:string):Study{return {id:"",title,method,stage:"Planning",objective:"",target:30,people:[],entries:[],draft:"",values:"",effects:"",revision:0,owned:true}}
const titles=["Community wellbeing and urban green spaces","Sleep quality among shift workers","Experiences of remote care"];
export const samples=titles.map((title,i)=>{
 const s=blank(title,methods[i]);s.id="demo"+i;s.demo=true;s.stage=["Collection","Recruitment","Analysis"][i];s.objective=["Explore how access to urban green spaces relates to residents’ wellbeing.","Describe sleep patterns among adults working rotating shifts.","Understand experiences of accessing follow-up care remotely."][i];
 s.target=[60,80,25][i];s.people=Array.from({length:[38,24,18][i]},(_,j)=>({id:String(j),code:"P-"+String(j+1).padStart(3,"0"),status:"Enrolled",role:"Participant"}));
 s.entries=Array.from({length:[8,5,3][i]},(_,j)=>({id:String(j),title:["Field observations","Interview notes","Session memo"][j%3]+" "+(j+1),kind:"Field note",date:"2026-11-25",text:["The participant described easier access to outdoor spaces and more regular walking.","Participants reported frequent changes to their sleep routine between shifts.","The participant appreciated the convenience of remote visits and requested clearer follow-up instructions."][i],code:["Access","Routine","Follow-up"][i]}));
 return s;
});
export function summarize(input:string){
 const lines=input.match(/[^.!?\n]+[.!?]?/g)?.map(x=>x.trim()).filter(Boolean).slice(0,150)||[];
 const stop=new Set("the a an or in and to of is on for was they were it with as from this that by their".split(" "));
 const words=lines.map(s=>new Set((s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>!stop.has(w))));
 const weights=words.map((a,i)=>words.map((b,j)=>i===j?0:[...a].filter(w=>b.has(w)).length/(Math.sqrt(a.size*b.size)||1)));
 const sums=weights.map(w=>w.reduce((a,b)=>a+b,0));let ranks=lines.map(()=>1);
 for(let step=0;step<15;step++)ranks=ranks.map((_,i)=>.15+.85*weights.reduce((v,w,j)=>v+(sums[j]?ranks[j]*w[i]/sums[j]:ranks[j]/lines.length),0));
 return lines.map((t,i)=>({t,i,r:ranks[i]})).sort((a,b)=>b.r-a.r).slice(0,3).sort((a,b)=>a.i-b.i).map(x=>x.t).join("\n");
}
export function overlap(draft:string,source:string){
 const tokens=(s:string)=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
 const d=tokens(draft),s=tokens(source),phrases=new Set(s.slice(4).map((_,i)=>s.slice(i,i+5).join(" ")));
 const hit=new Set<number>(),examples=new Set<string>();d.slice(4).forEach((_,i)=>{const p=d.slice(i,i+5).join(" ");if(phrases.has(p)){examples.add(p);for(let j=i;j<i+5;j++)hit.add(j)}});
 return {percent:d.length?100*hit.size/d.length:0,examples:[...examples].slice(0,8)};
}
export function pool(raw:string){
 const rows=raw.trim().split(/\n/).map(line=>{const v=line.split(",").map(x=>x.trim());if(v.length!==3||v.some(x=>!x)||!Number.isFinite(+v[1])||!Number.isFinite(+v[2])||+v[2]<=0)throw Error("Each row needs a study name, an effect estimate and a positive standard error.");return {name:v[0],x:+v[1],se:+v[2]};});
 if(rows.length<2)throw Error("Enter at least two independent estimates.");
 const sum=rows.reduce((a,r)=>a+1/r.se**2,0),x=rows.reduce((a,r)=>a+r.x/r.se**2,0)/sum,se=1/Math.sqrt(sum);
 return [...rows,{name:"Pooled effect",x,se}];
}
