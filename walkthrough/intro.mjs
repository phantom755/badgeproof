import {c,box,txt,point,ring,layer,rad,line,alpha,corner,corners,group,shadow,hatch,
  code,textLines,tick,proofmark,sticker,stroke,ramp,ease,clamp,mix,smooth,enter,
  ink,dark,green,muted,mist,paper,white,lime,blue,amber,coral} from './paper.mjs'
import {host,speaker,trace} from './evidence.mjs'

function strap(x,y,color){
  layer(x,y,0,1,()=>{
    shadow(()=>box(-25,-1240,50,1216,color,5),.25,2,10)
    for(const i of [-1,1]){
      stroke(i*21,-1238,i*21,-30,ink,1.5,[5,4])
      stroke(i*18,-1238,i*18,-30,'#fff7',1)
    }
    for(let v=-1240;v<-48;v+=87){
      hatch(-11,v,22,18,'#0a352760',6,3)
      stroke(-10,v+32,11,v+32,'#0a352760',2)
    }
    const steel=c.createLinearGradient(-32,0,32,0)
    for(const [i,z] of [[0,'#84968a'],[.28,'#eff3dd'],[.45,'#b9c1b3'],[.72,'#fffdea'],[1,'#8f9c90']])steel.addColorStop(i,z)
    box(-30,-45,60,32,steel,5,'#556555')
    box(-18,-32,36,6,'#465449',4)
    box(-17,-17,34,48,null,16,steel,8)
    box(-28,10,56,37,steel,5,'#516456')
    stroke(-20,23,20,23,'#526657',2)
    stroke(-20,30,20,30,'#526657',2)
  })
}
// The opening shows the starting paper stock. The rendered SVG is shown later.
function sleeve(row,x,y,angle,k,name,bg){
  layer(x,y,angle,k,()=>{
    const W=654,H=422
    shadow(()=>box(-354,-265,708,498,'#08231dbc',24),.21,19,23)
    box(-354,-265,708,498,'#cee6d947',24,'#e6f6e88f',3)
    box(-346,-257,692,482,null,16,'#b1d7c273',1.7)
    box(-54,-252,108,24,dark,12,'#d1dccf',2)
    box(-W/2,-H/2,W,H,white,3)
    box(-327,-211,654,72,'#143831',2)
    txt('FL',-294,-161,43,'Atkinson',lime)
    txt('FIELD LAB',-223,-163,31,'Atkinson',white)
    txt('OPEN DAY',-44,-164,23,'Atkinson',white)
    hatch(93,-211,190,72,lime,20,11)
    txt(name,0,33,84,'Atkinson',ink,'center',-1.5,590)
    stroke(-290,116,290,116,line,2)
    txt(row.role,-292,172,31,'Atkinson',ink)
    txt(row.member,291,172,31,'Atkinson',ink,'right',1)
    group(()=>{
      c.beginPath();c.roundRect(-353,-263,706,495,22);c.clip()
      const gloss=c.createLinearGradient(-300,-180,245,192)
      gloss.addColorStop(0,'#ffffff24');gloss.addColorStop(.38,'#ffffff00')
      gloss.addColorStop(.80,'#ffffff00');gloss.addColorStop(1,'#ffffff0f')
      box(-354,-265,708,498,gloss)
    })
    strap(0,-266,bg)
  })
}
function hero(s,end){
  const t=s.local
  box(0,0,1920,1080,paper)
  const bg=c.createLinearGradient(975,0,1920,1000)
  bg.addColorStop(0,'#1c5344');bg.addColorStop(1,'#082d24')
  box(977,0,950,1080,bg)
  group(()=>{
    c.beginPath();c.rect(977,0,943,1080);c.clip()
    for(let r=0;r<24;r++)for(let i=0;i<23;i++)point(1000+i*44,12+r*46,1.9,'#bfd9ae34')
    const swing=(a,b,delay)=>a+b*Math.exp(-.82*Math.max(0,t-delay))*Math.sin(3.9*(t-delay))
    const p1=ramp(t,-.17,.93),p2=ramp(t,.18,.94)
    const left=1340+81*(1-p2), right=1552
    sleeve(speaker,left,774-84*(1-p2),swing(7,9,.18),.829,speaker.printed,amber)
    sleeve(host,right,308-62*(1-p1),swing(-8,7,-.17),.86,end?host.label:host.printed,lime)
    if(end){
      const a=ramp(t,1.4,.45)
      alpha(a,()=>layer(1658,478,-11,1.17-.17*a,()=>{
        point(0,0,62,lime);ring(0,0,52,ink,2);tick(0,0,2.1)
      }))
    }
  })
  proofmark(116,105,1.55,ink,paper)
  txt('Badgeproof',179,124,54,'Heavy',ink,'left',-2.3)
  if(end){
    enter(t,.1,()=>{
      txt('Try it with',79,350,126,'SerifTitle',ink,'left',-5,845)
      txt('Alex.',81,510,151,'Quote',green,'left',-5,845)
    })
    enter(t,.6,()=>{
      textLines(['Unzip the project. Open the file','below and search for Alex.'],91,627,57,41,'Sans',ink,820)
      box(90,740,758,94,ink,10)
      code('sample/review.html',128,801,37,lime,'left',660,.4)
    })
    enter(t,1.2,()=>{
      code('@PHANTOM755    /    INDIVIDUAL ENTRY',91,924,23,muted)
      textLines(['OpenAI Codex built the workflow and film.','Spark made the recorded choices.'],90,979,38,29,'Sans',ink,824)
    })
  }else{
    enter(t,-.55,()=>{
      txt('Which Alex',79,379,139,'SerifTitle',ink,'left',-6,848)
      txt('needs the',81,526,139,'SerifTitle',ink,'left',-5,848)
    })
    enter(t,-.55,()=>{
      box(88,641,541*ramp(t,.20,.63),61,lime,3)
      txt('accent?',76,683,157,'Quote',ink,'left',-6,838)
    })
    enter(t,.84,()=>{
      textLines(['Two badges say Alex Kim.','Only one needs a reprint.'],92,813,61,46,'Sans',ink,810)
    })
    code('FICTIONAL EVENT    /    LOCAL SPARK DEMO',92,992,23,muted)
  }
}
export const open=s=>hero(s,false)
export const close=s=>hero(s,true)

function note(t,x,person,delay,lines){
  const p=ramp(t,delay,.7),isHost=person===host
  alpha(p,()=>layer(x,212+160*(1-p),0,1,()=>{
    shadow(()=>box(0,0,811,617,white,9),.15,12,24)
    box(0,0,811,12,isHost?green:'#b35a2a',4)
    code(person.ticket+'   /   '+person.source,50,82,24,muted)
    txt(person.printed,50,172,65,'Heavy',ink,'left',-1.8)
    txt(person.role,52,220,32,'Sans',muted)
    const highlight=ramp(t,3.2+delay)
    box(577,110,180,93,highlight>.02?(isHost?lime:amber):paper,10)
    code(person.member,667,172,44,ink,'center',162,.2)
    stroke(49,261,762,261,line,2,[9,6])
    const a=ramp(t,5.1+delay,.5)
    const row=isHost?2:0
    c.font='44px Quote';c.letterSpacing='-1px'
    const prefix=isHost?'':'Please keep '
    const quote=isHost?'“Álex Kim”':'“Alex Kim”'
    box(46+c.measureText(prefix).width,300+63*row,a*(c.measureText(quote).width+10),58,isHost?'#d9f5b7':'#ffe2bc',3)
    textLines(lines,51,347,63,44,'Quote',ink,711,'left',-1)
    alpha(ramp(t,6.6+delay,.42),()=>{
      const y=545
      point(73,y,24,isHost?lime:'#f6d3a7')
      if(isHost)tick(73,y,.9)
      else stroke(60,y,86,y,ink,4)
      txt(isHost?'Check a replacement':'Keep the original',118,y+13,36,'Bold',ink)
    })
  }))
}
export function inbox(s){
  const t=s.local
  note(t,108,host,.05,['My ticket says “Alex Kim”.','For the badge, use','“Álex Kim” please.'])
  note(t,1001,speaker,.33,['Please keep “Alex Kim”','on my badge. The suggestion','“Álex Kim” is for somebody else.'])
  enter(t,2.6,()=>{
    txt('Match each note by',808,948,52,'Sans',ink,'center',-1.2)
    txt('member ID.',1209,948,54,'Heavy',green,'center',-1)
  })
}
