export type Estimate={name:string,x:number,se:number};
export type Model="Common effect"|"Random effects (DL)";
export const common:Model="Common effect";
export function parseStudies(raw:string):Estimate[]{
 const lines=raw.trim().split(/\r?\n/).filter(line=>line.trim());
 if(lines.length<2||lines.length>200)throw Error("Enter between 2 and 200 independent estimates.");
 return lines.map((line,i)=>{
  const fields=line.split(",").map(x=>x.trim()),x=Number(fields[1]),se=Number(fields[2]);
  if(fields.length!==3||fields.some(v=>!v)||!Number.isFinite(x)||!Number.isFinite(se)||se<=0)throw Error("Check row "+(i+1)+". Enter study name, effect and positive standard error.");
  return {name:fields[0],x,se};
 });
}
export function combine(rows:Estimate[],model:Model){
 const weights=rows.map(r=>1/r.se**2),total=weights.reduce((s,v)=>s+v,0);
 const fixed=rows.reduce((s,r,i)=>s+r.x*weights[i],0)/total;
 const q=rows.reduce((s,r,i)=>s+weights[i]*(r.x-fixed)**2,0),df=rows.length-1;
 const c=total-weights.reduce((s,v)=>s+v*v,0)/total;
 const tau2=c>0?Math.max(0,(q-df)/c):0;
 const w=model===common?weights:rows.map(r=>1/(r.se**2+tau2));
 const sum=w.reduce((s,v)=>s+v,0),x=rows.reduce((s,r,i)=>s+r.x*w[i],0)/sum,se=1/Math.sqrt(sum);
 if(![x,se,q,tau2].every(Number.isFinite)||!se)throw Error("These magnitudes exceed the numeric range. Rescale the inputs.");
 return {x,se,q,df,tau2,i2:q?Math.max(0,100*(q-df)/q):0,weights:w.map(v=>100*v/sum)};
}
export const exampleEffects="Study A, 0.28, 0.12\nStudy B, 0.50, 0.17\nStudy C, -0.08, 0.09\nStudy D, 0.12, 0.14\nStudy E, 0.35, 0.10\nStudy F, 0.06, 0.08";
