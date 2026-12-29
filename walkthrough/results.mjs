import { c,box,txt,point,ring,layer,alpha,corner,corners,group,shadow,hatch,code,
  textLines,tick,sticker,stroke,ramp,clamp,mix,smooth,enter,mark,
  ink,dark,green,muted,mist,paper,white,lime,blue,amber,line } from './paper.mjs'
import {base,extra,pairs} from './evidence.mjs'

function dot(x,y,match,r=15){
  if(match){point(x,y,r,lime);tick(x,y,.52,ink,5.2)}
  else {
    box(x-r,y-r,r*2,r*2,amber,4)
    for(let j of [-1,1])stroke(x+4*j,y-6,x+4*j,y+6,ink,4)
  }
}
export function score(s){
  const t=s.local
  enter(t,.08,()=>{
    txt('How often did the desk agree?',92,249,93,'SerifTitle',white,'left',-3.3,1735)
    txt('Each mark compares one decision with the answer key.',96,330,43,'Sans',mist,'left',-.8,1640)
  })
  for(const [j,b] of [base,extra].entries()){
    let y=470+149*j
    const start=.4+j*2.35
    enter(t,start,()=>{
      code(j?'FOLLOW-UP':'MAIN SET',100,y-18,25,mist)
      txt(b.checks.filter(Boolean).length+' / '+b.checks.length,96,y+56,62,'Heavy',white,'left',-2)
    })
    for(const [i,correct] of b.checks.entries()){
      const x=489+i*44.2
      const f=ramp(t,start+.30+i*.062,.34)
      alpha(f,()=>layer(x,y+8,0,f,()=>dot(0,0,correct)))
    }
  }
  stroke(98,747,1814,747,'#42695c',2)
  enter(t,3.45,()=>{
    dot(121,830,true,18)
    txt('36 matched',168,847,50,'Bold',white,'left',-1.5)
    dot(716,830,false,18)
    txt('8 extra holds',761,847,50,'Bold',white,'left',-1.5)
  })
  enter(t,5.3,()=>{
    textLines(['All 12 previews used the right name on these synthetic cases.'],100,948,45,42,'Sans',lime,1705,'left',-.65)
  })
}

export function compare(s){
  const t=s.local
  enter(t,.08,()=>{
    txt('Would the other GPU agree?',94,227,97,'SerifTitle',ink,'left',-4,1733)
    code('INTEL ARC B580     /     AMD RADEON RX 7900 XTX',99,312,29,muted)
  })
  for(const [j,x] of pairs.entries()){
    const col=j%22,row=Math.floor(j/22),px=140+78*col,py=426+83*row
    const f=ramp(t,.64+j*.048,.26)
    if(f===0)continue
    alpha(f,()=>layer(px,py,0,f,()=>{
      if(x.same){
        point(0,0,26,green);tick(0,0,.84,lime,5)
      }else{
        box(-27,-27,54,54,amber,9);txt('!',0,14,41,'Heavy',ink,'center')
      }
    }))
    if(!x.same){
      const a=clamp((t-5.24)/.48)
      alpha(a,()=>{
        ring(px,py,38,ink,3)
        stroke(px,py+38,px,763,ink,2.5)
        code(x.ticket,px,794,24,ink,'center')
      })
    }
  }
  enter(t,5.15,()=>{
    txt('87 of 88 replies matched.',92,872,65,'Heavy',ink,'left',-2.1,1190)
  })
  enter(t,6.42,()=>{
    txt('Same model, separate runs. All 44 decisions and all 12 proof layouts matched.',97,955,41,'Sans',green,'left',-.62,1703)
  })
}

function response(t,x,delay,device,lines,detail){
  enter(t,delay,()=>{
    shadow(()=>box(x,388,802,438,white,11),.12,9,19)
    hatch(x,388,802,14,amber,18,9)
    code(device,x+47,471,29,muted)
    textLines(lines,x+45,571,58,48,'Bold',ink,720,'left',-1.14)
    code(detail,x+48,716,26,green,'left',699,.3)
  })
  const f=ramp(t,delay+1.12,.32)
  alpha(f,()=>layer(x+644,755,-6,1.13-.13*f,()=>{
    box(-90,-37,180,74,amber,6)
    box(-83,-30,166,60,null,4,ink,2)
    txt('HOLD',0,15,41,'Heavy',ink,'center',3)
  }))
}
export function changed(s){
  const t=s.local
  sticker('T208   /   FOLLOW-UP',112,143,amber,ink,24)
  enter(t,.06,()=>txt('One answer changed.',99,308,100,'SerifTitle',ink,'left',-3.7,1540))
  enter(t,.28,()=>{
    txt('李薇',1793,259,94,'Sans',green,'right',6,344)
    code('U+674E   U+8587',1793,312,23,muted,'right')
  })
  response(t,110,.34,'INTEL ARC B580',
    ['The first reading chose','no exact name.'],'First choice    –')
  response(t,1006,2.61,'RADEON RX 7900 XTX',
    ['The font lacked both','requested characters.'],'First choice    A')
  enter(t,4.74,()=>txt('Same hold, different reason. A person still needs to follow up.',
    960,940,47,'Bold',ink,'center',-1.18,1730))
}
