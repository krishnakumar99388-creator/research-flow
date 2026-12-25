"use client";
import {Meta} from "./meta";
import {useState} from "react";
import {pool, type Study} from "../lib/research";
function downloadSVG(){const chart=document.querySelector("#analysis-plot");if(!chart)return;const url=URL.createObjectURL(new Blob([chart.outerHTML],{type:"image/svg+xml"}));const a=document.createElement("a");a.href=url;a.download="fieldwork-chart.svg";a.click();setTimeout(()=>URL.revokeObjectURL(url),500);}
export function Analysis({study,save}:{study:Study,save:(s:Study)=>Promise<void>}){
 const [section,Section]=useState("Meta-analysis");
 return <><div className="studio-switch">{["Meta-analysis","Descriptive statistics"].map(v=><button className={section===v?"current":""} key={v} onClick={()=>Section(v)}>{v}</button>)}</div>{section==="Meta-analysis"?<Meta study={study} save={save}/>:<Descriptive study={study} save={save}/>}</>
}
function Descriptive({study,save}:{study:Study,save:(s:Study)=>Promise<void>}){
 const [type,T]=useState("Histogram"),[values,V]=useState(study.values),[effects,E]=useState(study.effects);
 const meta=type==="Forest plot";let error="",summary="",plot:any=null;try{
 if(meta&&effects.trim()){const rows=pool(effects),lo=Math.min(0,...rows.map(r=>r.x-1.96*r.se)),hi=Math.max(0,...rows.map(r=>r.x+1.96*r.se)),pos=(v:number)=>170+(v-lo)/(hi-lo)*290,last=rows[rows.length-1];summary="Pooled effect "+last.x.toFixed(3)+"   ·   95% CI "+(last.x-1.96*last.se).toFixed(3)+" to "+(last.x+1.96*last.se).toFixed(3);
 plot=<svg xmlns="http://www.w3.org/2000/svg" id="analysis-plot" viewBox={'0 0 560 '+(rows.length*34+36)}><line x1={pos(0)} x2={pos(0)} y1="2" y2={rows.length*34} stroke="#aaa" strokeDasharray="3 3"/>{rows.map((r,i)=><g key={i} transform={'translate(0 '+(22+34*i)+')'}><text x="2" fontSize="13">{r.name.slice(0,22)}</text><line x1={pos(r.x-1.96*r.se)} x2={pos(r.x+1.96*r.se)} stroke="#27786c" strokeWidth="2"/><circle cx={pos(r.x)} r="4" fill="#27786c"/><text x="475" fontSize="12">{r.x.toFixed(2)}</text></g>)}<text x="170" y={rows.length*34+20} fontSize="12">{lo.toFixed(2)}</text><text x="430" y={rows.length*34+20} fontSize="12">{hi.toFixed(2)}</text></svg>
 }else if(!meta&&values.trim()){
 const nums=values.trim().split(/[\s,;]+/).map(Number);if(nums.some(n=>!Number.isFinite(n))||nums.length>10000)throw Error("Enter up to 10,000 finite numbers.");
 const n=nums.length,mean=nums.reduce((a,b)=>a+b,0)/n,sd=n>1?Math.sqrt(nums.reduce((s,x)=>s+(x-mean)**2,0)/(n-1)):null;
 const sorted=[...nums].sort((a,b)=>a-b),median=(sorted[(n-1)>>1]+sorted[n>>1])/2;
 summary='N = '+n+'   ·   Mean '+mean.toFixed(2)+'   ·   Median '+median.toFixed(2)+'   ·   Sample SD '+(sd?.toFixed(2)??'—');let min=sorted[0],max=sorted[n-1],range=max-min||1;
 const bins=Math.min(12,Math.max(1,Math.ceil(Math.sqrt(n)))),freq=Array(bins).fill(0);nums.forEach(x=>freq[Math.min(bins-1,Math.floor((x-min)/range*bins))]++);let top=Math.max(...freq);
 const point=(x:number,i:number)=>[42+i/(Math.max(1,n-1))*450,165-(x-min)/range*132];
 plot=<svg xmlns="http://www.w3.org/2000/svg" id="analysis-plot" viewBox="0 0 520 210"><path d="M40 20 V166 H495" fill="none" stroke="#819591"/>{type==="Histogram"?freq.map((f,i)=><rect key={i} x={43+i*450/bins} y={165-135*f/top} width={450/bins-2} height={135*f/top} fill="#478c7e"><title>{f} observations</title></rect>):<>{type==="Line chart"&&<polyline points={nums.map((x,i)=>point(x,i).join(",")).join(" ")} stroke="#27786c" fill="none"/>}{nums.map((x,i)=><circle key={i} cx={point(x,i)[0]} cy={point(x,i)[1]} r={n>300?1:3} fill="#27786c"><title>{x}</title></circle>)}</>}<g fontSize="12" fill="#405f56"><text x="4" y="33">{type==="Histogram"?top:max.toFixed(1)}</text><text x="4" y="164">{type==="Histogram"?0:min.toFixed(1)}</text><text x="40" y="187">{type==="Histogram"?min:1}</text><text x="465" y="187">{type==="Histogram"?max:n}</text><text x="205" y="204">{type==="Histogram"?"Observed value":"Observation number"}</text></g></svg>
 }
 }catch(e:any){error=e.message}
 return <><h3>Analysis studio</h3><label>Visualization<select value={type} onChange={e=>T(e.target.value)}>{["Histogram","Line chart","Dot plot"].map(t=><option key={t}>{t}</option>)}</select></label><label>{meta?"Independent studies, one per line":"Numeric observations"}<textarea value={meta?effects:values} onChange={e=>meta?E(e.target.value):V(e.target.value)} placeholder={meta?"Study A, 0.35, 0.12\nStudy B, 0.41, 0.18":"12, 18, 14, 17, 21"}/></label><p>{meta?"Enter study, effect, standard error. Fixed-effect inverse-variance pooling assumes a common effect and independent estimates on the same scale. Enter log effects for ratio measures. Results stay on the input scale.":"Separate measurements with commas, spaces or new lines."}</p>{error&&<p role="alert">{error}</p>}{plot&&<div className="plot">{plot}<strong>{summary}</strong></div>}<div className="actions"><button className="primary" disabled={!!error} onClick={()=>save({...study,values,effects})}>Save inputs</button>{plot&&<button onClick={downloadSVG}>Export graph</button>}</div></>
}
