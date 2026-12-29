import {c,box,txt,point,ring,layer,alpha,corner,corners,group,shadow,hatch,
  code,textLines,tick,sticker,stroke,ramp,clamp,mix,smooth,enter,mark,a4,
  ink,dark,green,muted,mist,paper,white,lime,blue,amber,line} from './paper.mjs'
import {host,trace,delivery,queue} from './evidence.mjs'

export function options(s){
  const t=s.local
  const reversed=smooth(t,4.06,.85)
  enter(t,.06,()=>{
    txt('A letter picks the spelling.',960,241,89,'SerifTitle',paper,'center',-3.4,1710)
    code('SPARK-X2.6-1.7B    /    Q4_K_M    /    INTEL ARC B580',960,318,27,mist,'center')
  })
  const order=reversed>.5?1:0
  const highlight=smooth(t,1.52,.48)*(1-smooth(t,3.77,.26))+smooth(t,5.16,.5)
  const panels=[{x:158,letter:'A'},{x:998,letter:'B'}]
  for(const [i,{x,letter}] of panels.entries()){
    box(x,427,764,189,'#174839',18,'#42715f',2)
    code(letter,x+82,539,57,paper,'center')
    stroke(x+158,471,x+158,573,'#4a7d67',2)
  }
  for(const i of [0,1]){
    const delta=i?1-reversed:reversed
    const x=mix(327,1167,delta), y=441+(i?-1:1)*114*Math.sin(Math.PI*reversed)
    const name=i?host.label:host.printed
    const focused=i?highlight:0
    layer(x+291,y+80,Math.sin(Math.PI*reversed)*(i?4:-4),1,()=>{
      shadow(()=>box(-291,-80,582,160,white,10),.16,9,9)
      alpha(focused,()=>box(-291,-80,582,160,lime,10))
      txt(name,0,25,72,'Atkinson',ink,'center',-1.3,469)
      alpha(focused,()=>{point(231,0,31,ink);tick(231,0,1.03,lime)})
    })
  }
  alpha(highlight,()=>{
    const label=order?'REVERSED OPTIONS':'ORIGINAL OPTIONS'
    code(label,960,738,24,mist,'center')
    txt(trace.runs[0].pair[order].raw,960,818,50,'Code',lime,'center',0,1520)
  })
  alpha(1-highlight,()=>{
    txt(t<3?'Spark can point to a quote in the message.':'Reverse the options and ask again.',
      960,794,46,'Sans',paper,'center',-.9,1720)
  })
  enter(t,5.71,()=>{
    txt('B and A pick the same quoted text.',960,932,46,'Bold',white,'center',-1,1530)
  })
}
function workbook(t){
  const x=778,y=265
  const W=994,H=532
  const reveal=ramp(t,2.23,.96)
  alpha(reveal,()=>layer(x,y+109*(1-reveal),0,1,()=>{
    shadow(()=>box(0,0,W,H,white,12),.26,18,28)
    box(0,0,W,100,green,11);box(0,56,W,44,green)
    txt('review.xlsx',45,68,49,'Bold',white,'left',-.9)
    code('QUEUE    /    EXCERPT',941,61,22,lime,'right')
    const columns=[48,231,440,682]
    for(let i=0;i<4;i++){
      code(['Ticket','Member','Route','Name to proof'][i],columns[i],166,26,muted,'left',265,.1)
    }
    for(let i=0;i<3;i++){
      const row=queue[i]
      const y=198+i*94
      stroke(45,y,943,y,line,1.7)
      enter(t,2.74+i*.23,()=>{
        box(426,y+16,145,63,row.label?lime:'#d8e6ed',5)
        ;[row.ticket,row.member,row.route,row.label||'–'].forEach((v,j)=>{
          txt(v,columns[j],y+61,37,j<2?'Code':'Bold',ink,'left',-.5,259)
        })
      },15)
    }
    const a=smooth(t,6.95,.42)
    box(27,527,204,77,lime,6)
    box(242,527,209,77,'#417360',6)
    alpha(a,()=>box(242,527,209,77,lime,6))
    for(const i of [0,1])txt(delivery.workbook.sheets[i],130+217*i,578,34,'Bold',i&&!a?white:ink,'center')
    enter(t,7.4,()=>{
      tick(751,573,1.3,lime)
      code('0 FORMULAS',939,583,22,mist,'right')
    })
  }))
}
export function tools(s){
  const t=s.local
  enter(t,.03,()=>txt('SparkACEHarness',85,223,91,'SerifTitle',paper,'left',-3.8,1410))
  const stages=[
    [.28,'Read roster and notes','edge-tables.inspect'],
    [1.36,'Check choices and fit','Badgeproof host'],
    [2.35,'Write two sheets','edge-tables.excel'],
    [4.5,'Count the decisions','edge-workbook.query'],
    [6.4,'Reopen both sheets','edge-tables.inspect']
  ]
  stroke(123,349,123,879,'#3f6d5b',4)
  stroke(123,349,123,349+530*clamp((t-.36)/6.25),lime,5)
  for(const [i,[at,title,op]] of stages.entries()){
    const y=352+i*132
    const done=ramp(t,at,.4)
    point(123,y,28,dark);ring(123,y,27,mist,2)
    alpha(done,()=>{point(123,y,28,lime);tick(123,y,1.06,ink)})
    alpha(.44+.56*done,()=>{
      txt(title,185,y+2,39,'Bold',white,'left',-1,560)
      code(op,185,y+46,26,mist,'left',540,.1)
    })
  }
  workbook(t)
  enter(t,6.9,()=>{
    code('30 RECORDS    /    9 PROOF    6 KEEP    15 HOLD',1272,940,24,lime,'center')
  })
}
export function cut(s){
  const t=s.local
  const left=1118,y=115,W=624,H=624*297/210
  const tag=(x,z,text,color,at)=>{
    const a=ramp(t,at,.5)
    layer(x,z,0,a*.12+.88,()=>{
      alpha(a,()=>{point(0,0,30,color);ring(0,0,30,ink,2);txt(text,0,11,32,'Code',ink,'center')})
    })
  }
  code('SAVED FILE   /   SAMPLE/CUT.SVG',102,218,26,green)
  enter(t,.12,()=>{
    textLines(['Check before','cutting.'],94,382,127,118,'SerifTitle',ink,922,'left',-4.3)
  })
  const notes=[
    [.51,'4','Álex Kim','B101'],
    [1.64,'5','Ella Madeleine Norwood-Banks','B114']
  ]
  for(const [i,[at,id,name,member]] of notes.entries()){
    const base=630+i*90
    enter(t,at,()=>{
      point(144,base-10,30,i?blue:lime);txt(id,144,base+1,32,'Code',ink,'center')
      txt(name,211,base+3,40,'Bold',ink,'left',-.82,615)
      code(member,956,base+2,31,muted,'right')
    })
  }
  enter(t,3.24,()=>{
    stroke(106,793,958,793,line,2)
    textLines(['Print A4 at actual size and measure the','50 mm line. The demo stops at the file.'],109,867,56,40,'Sans',ink,894,'left',-.6)
  })
  layer(left,y,0,1,()=>{
    shadow(()=>box(0,0,W,H,white),.18,13,32)
    c.drawImage(a4,0,0,W,H)
    const mm=W/210
    tag(110*mm,76.5*mm,'4',lime,.51)
    tag(14.5*mm,140*mm,'5',blue,1.64)
    mark(120*mm,276*mm,81*mm,15*mm,t,3.68,7.24,green)
  })
}
