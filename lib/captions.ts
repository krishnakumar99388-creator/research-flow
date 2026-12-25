export type Cue={id:string,start:number,end:number,text:string,translation:string,note:string};
export function clock(t:number,millis=false){const ms=Math.max(0,Math.round(t*1000));return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,"0")).join(":")+(millis?"."+String(ms%1000).padStart(3,"0"):"")}
export function parseCaptions(raw:string):Cue[]{
 const cues:Cue[]=[];
 function seconds(stamp:string){const parts=stamp.replace(",",".").split(":").map(Number);return parts.reduce((sum,n)=>sum*60+n,0)}
 for(const block of raw.replace(/^\uFEFF/,"").replace(/\r/g,"").trim().split(/\n\s*\n/)){
 const lines=block.split("\n"),index=lines.findIndex(l=>l.includes("-->"));if(index<0)continue;
 const match=lines[index].trim().match(/^((?:\d+:)?\d{2}:\d{2}[.,]\d{3})\s*-->\s*((?:\d+:)?\d{2}:\d{2}[.,]\d{3})(?:\s|$)/);
 if(!match)throw Error("A caption timestamp is invalid.");const start=seconds(match[1]),end=seconds(match[2]),text=lines.slice(index+1).join(" ").replace(/<[^>]+>/g,"").trim();
 if(end<=start||!text)throw Error("A caption is empty or ends before it starts.");
 cues.push({id:crypto.randomUUID(),start,end,text,translation:"",note:""});}
 if(!cues.length||cues.length>1500)throw Error("Choose an SRT or WebVTT file containing 1–1,500 timed captions.");return cues.sort((a,b)=>a.start-b.start);
}
export function mentionsAnger(text:string){return /\bI(?:['’]m| am| feel| felt| was| became| got)\s+(?:(?:really|quite|very|so)\s+)?(?:angry|furious|irritated)\b/i.test(text)}
export function exportVtt(cues:Cue[],translated:boolean){return "WEBVTT\n\n"+[...cues].sort((a,b)=>a.start-b.start).filter(c=>translated?c.translation:c.text).map(c=>clock(c.start,true)+" --> "+clock(c.end,true)+"\n"+(translated?c.translation:c.text).replace(/\n\s*\n/g,"\n")).join("\n\n")+"\n"}
