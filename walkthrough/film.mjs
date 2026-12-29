// Frame coordinates are fixed so the source screenshots are shown 1:1.
import {locate,total} from './sequence.mjs'
import {c,frame,box,mast,group,hatch,stroke,ink,dark,paper,lime,amber,smooth} from './paper.mjs'
import {open,close,inbox} from './intro.mjs'
import {screenshot} from './screens.mjs'
import {options,tools,cut} from './flow.mjs'
import {score,compare,changed} from './results.mjs'
const plan=[
  [open],[inbox,'Roster lookup'],[options,'Local inference',true],[screenshot,'Inspect model replies'],
  [tools,'Delivery receipts',true],[screenshot,'Run details'],[screenshot,'Check the host’s proof'],
  [screenshot,'Check the long name'],[screenshot,'Use the sheet'],[cut,'Actual A4 export'],
  [screenshot,'A separate review'],[score,'44 fictional requests',true],
  [compare,'Hardware check'],[changed,'A closer look'],[close]
]
function page(s){
  const [fn,title,deep]=plan[s.i]
  box(0,0,1920,1080,deep?ink:paper)
  if(title)mast(s,title,deep)
  fn(s)
}
function wipe(u,color){
  const x=-288+(1920+576)*u
  group(()=>{
    c.transform(1,0,-.19,1,x,0)
    box(0,0,95,1080,color)
    hatch(0,0,26,1080,ink,21,6)
    stroke(68,0,68,1080,ink,2,[8,8])
  })
}
export function draw(i){
  const s=locate(i)
  c.reset()
  group(()=>page(s))
  const beat=i-s.first
  if(s.i&&beat<10){
    // A stripe of paper separates the three parts of the story.
    if([1,4,10,14].includes(s.i)){
      const u=smooth(beat,0,9), x=-288+2496*u
      group(()=>{
        c.beginPath();c.moveTo(x+52,0);c.lineTo(1920,0);c.lineTo(1920,1080)
        c.lineTo(x-153.2,1080);c.closePath();c.clip()
        page(locate(s.first-1))
      })
      wipe(u,s.i===10?amber:lime)
    }
  }
  return frame
}
