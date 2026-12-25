const segmenter = new Intl.Segmenter("und", { granularity: "word" });
function words(value: string) {
  return Array.from(segmenter.segment(value.normalize("NFKC").toLowerCase()))
    .filter(segment => segment.isWordLike).map(segment => segment.segment);
}
type Input = { draft: string; entries: {kind:string;text:string}[] };
export function similarity(study: Input) {
  const draft = words(study.draft);
  const refs = study.entries.filter(e => e.kind === "Reference");
  const sources = refs.map(r=>words(r.text));
  const missing = sources.filter(s=>s.length<5).length;
  const ready = draft.length>=5 && sources.length>0 && !missing;
  let covered=0;
  if(ready){
    const phrases=new Set<string>();
    for(const source of sources) for(let i=0;i<=source.length-5;i++)
      phrases.add(source.slice(i,i+5).join(" "));
    let end=0;
    for(let i=0;i<=draft.length-5;i++){
      if(phrases.has(draft.slice(i,i+5).join(" "))){
        covered+=i+5-Math.max(i,end);
        end=i+5;
      }
    }
  }
  const pass = ready && covered*100 < draft.length*5;
  return {ready,pass,covered,total:draft.length,sources:sources.length,missing,percent:ready?100*covered/draft.length:null};
}
export function gateMessage(study:Input & {stage:string}, previousStage?:string){
  const stages=["Planning","Recruitment","Collection","Analysis","Writing","Complete"];
  const advancing=previousStage!==undefined && stages.indexOf(study.stage)>stages.indexOf(previousStage);
  if(study.stage!=="Complete" && !(advancing && study.draft.trim()))return "";
  return similarity(study).pass?"":"Open Writing and bring overall source similarity below 5% before advancing. You can still save and revise your draft.";
}
