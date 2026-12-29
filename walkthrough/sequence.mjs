// One bar lasts 2.4 seconds. At 25 fps, all edits fall on exact frames.
export const fps=25, bar=2.4
export const scenes=[
  [3,'Two Alex Kims',[
    'Badgeproof. At a fictional event, two badges say Alex Kim.',
    'Only one person asked for an accent. Which badge needs replacing?']],
  [4,'Match the member ID',[
    'Host B101 asks for Álex Kim. Speaker B102 wants to keep Alex Kim.',
    'Match each ticket to the roster by member ID. The name alone cannot tell them apart.']],
  [4,'Make the model point',[
    'Spark-X2.6-1.7B runs locally. It chooses an action and a letter pointing to text in the note.',
    'Reverse the choices. B, then A. Both select Álex Kim, including the accent.']],
  [3,'Read both replies',[
    'Open Inspect model replies. The two recorded answers for T01 point to the same text.',
    'The two prompts use the same model. A match still needs a human check.']],
  [4,'Build the workbook',[
    'SparkACEHarness reads the roster and notes. The host checks the replies and the fit.',
    'The Harness writes review.xlsx, counts the decisions, then reopens Queue and Source.']],
  [3,'Check the saved file',[
    'Run details shows 30 rows on each sheet. The local check matched 589 cells against ledger.tsv and evidence.tsv.',
    'An invalid choice and a damaged workbook both failed the checks.']],
  [3,'Review the proof',[
    'The host’s note, ID and rendered insert agree. The speaker keeps the original.',
    'A volunteer can now add T01 to the sheet. There is no printer connection.']],
  [3,'Fit the full name',[
    'T15 needs the entire name Ella Madeleine Norwood-Banks.',
    'At 30 points it fits in two lines. Check it and add the second proof.']],
  [3,'Reuse a sheet',[
    'Open Sheet. Only T01 and T15 were selected.',
    'Set the first available position to four, leaving three used spaces blank. Save as SVG.']],
  [3,'Check the result',[
    'The saved A4 file contains the two selected inserts. Check the IDs before cutting.',
    'Use actual size and measure the 50 mm line on paper. This demo stops at the file.']],
  [4,'Catch the wrong spelling',[
    'T19 says Jin S. for the brochure and Jin Sun-Wu for the badge.',
    'Both replies chose B. The second B points to the brochure name. The desk holds the ticket.']],
  [5,'Count every hold',[
    'Compared with the fixed key, 26 of 30 decisions matched. On 14 more messages, 10 matched.',
    'All 12 proposed proofs had the expected name. Eight extra holds cost the volunteer time.',
    'These are synthetic cases. A correct hold is different from a missed correction.']],
  [5,'Compare two GPUs',[
    'The same model ran separately on an Intel Arc B580 and AMD Radeon RX 7900 XTX.',
    '87 of 88 raw replies matched. All 44 actions and all 12 proposed layouts matched.']],
  [4,'Find the changed reply',[
    'T208 requests two characters. On the Arc, the first reading chose no exact name.',
    'On the Radeon, the name was selected, but the badge font lacked both characters. Both runs held the ticket.']],
  [4,'Try it locally',[
    'Unzip Badgeproof and open sample/review.html. Search Alex and compare the two IDs.',
    'Individual entry by phantom755. OpenAI Codex built the workflow and this film. Spark made the recorded choices.']]
].map(([bars,name,cues],i)=>({bars,name,cues,i}))
let frames=0
for(const s of scenes){
  s.first=frames
  s.length=s.bars*60
  frames+=s.length
}
export const total=frames
export function locate(i){
  if(!Number.isInteger(i)||i<0||i>=total)throw Error('Frame outside the film')
  const scene=scenes.findLast(s=>s.first<=i)
  return {...scene,local:(i-scene.first)/fps,seconds:i/fps,duration:scene.length/fps}
}
export function tc(t,ms=false){
  const pad=(val,k=2)=>String(val).padStart(k,'0')
  const m=Math.round(t*1000)
  const clock=pad(Math.floor(m/60000))+':'+pad(Math.floor(m/1000)%60)
  return ms?'00:'+clock+'.'+pad(m%1000,3):clock
}
export function transcript(){
  let out='WEBVTT\n\n'
  for(const scene of scenes){
    const d=scene.length/fps/scene.cues.length
    for(const [i,cue] of scene.cues.entries()){
      const start=scene.first/fps+i*d
      out+=tc(start,true)+' --> '+tc(start+d-.08,true)+'\n'
      let line=''
      for(const word of cue.split(' ')){
        if(line.length+word.length>44){out+=line+'\n';line=''}
        line+=(line?' ':'')+word
      }
      out+=line+'\n\n'
    }
  }
  return out
}
