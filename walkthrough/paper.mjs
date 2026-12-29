// Primitive drawing operations for the 1920 x 1080 film.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas'
import { Resvg } from '@resvg/resvg-js'
import { createRequire } from 'node:module'
import { path,read } from './evidence.mjs'
import { tc, total, fps } from './sequence.mjs'

const req=createRequire(import.meta.url)
const font=(name,weight,alias,style='normal')=>{
  const file=req.resolve('@fontsource/'+name+'/files/'+name+'-latin-'+weight+'-'+style+'.woff2')
  if(!GlobalFonts.registerFromPath(file,alias))throw Error('Missing font '+file)
}
font('dm-sans',500,'Sans')
font('dm-sans',700,'Bold')
font('dm-sans',900,'Heavy')
font('fraunces',700,'SerifTitle')
font('fraunces',600,'Quote','italic')
font('ibm-plex-mono',500,'Code')
if(!GlobalFonts.registerFromPath(path('AtkinsonHyperlegible-Bold.ttf'),'Atkinson'))throw Error('Badge font')
export const w=1920,h=1080
export const frame=createCanvas(w,h),c=frame.getContext('2d')
const svg=new Resvg(read('sample/cut.svg'),{fitTo:{mode:'width',value:1260}}).render()
export const a4=await loadImage(svg.asPng())
export const shots={}
for(const name of ['proof','readings','conflict','checks','longname','sheet']){
  const folder=name==='longname'?'walkthrough':'sample'
  const shot=await loadImage(read(folder+'/'+name+'.jpg'))
  if(shot.width!==1366||shot.height!==890)throw Error('Screenshot dimensions')
  shots[name]=shot
}
export const ink='#0d352c', dark='#092e26', paper='#f6f1e2', white='#fffdf5'
export const muted='#4a645a', mist='#b5d1be', lime='#c1ee86', green='#165e49'
export const amber='#ffb562', coral='#ff8861', blue='#9ed7fc', line='#c0c9b9'
export const clamp=x=>Math.min(1,Math.max(0,x))
export const ease=x=>1-(1-clamp(x))**4
export const ramp=(t,start=0,d=.55)=>ease((t-start)/d)
export const smooth=(t,a=0,d=.6)=>{const x=clamp((t-a)/d);return x*x*(3-2*x)}
export const mix=(a,b,p)=>a+(b-a)*p
export const rad=a=>a*Math.PI/180
export function group(fn){c.save();try{fn()}finally{c.restore()}}
export function alpha(a,fn){
  if(a<=0)return
  group(()=>{c.globalAlpha*=clamp(a);fn()})
}
export function layer(x,y,angle,scale,fn){
  group(()=>{c.translate(x,y);c.rotate(rad(angle));c.scale(scale,scale);fn()})
}
export function enter(t,start,fn,dy=28,d=.55){
  const p=ramp(t,start,d)
  alpha(p,()=>layer(0,(1-p)*dy,0,1,fn))
}
export function box(x,y,W,H,fill,r=0,outline=null,size=1){
  if(W<=0||H<=0)return
  c.beginPath()
  if(r)c.roundRect(x,y,W,H,r)
  else c.rect(x,y,W,H)
  if(fill){c.fillStyle=fill;c.fill()}
  if(outline){c.strokeStyle=outline;c.lineWidth=size;c.stroke()}
}
export function point(x,y,r,color){
  if(r<=0)return
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
}
export function ring(x,y,r,color,weight=3){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=weight;c.stroke()
}
export function stroke(x,y,X,Y,color=ink,size=2,dash=[]){
  c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=size
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();c.setLineDash([])
}
export function shadow(fn,k=.18,offset=17,blur=35){
  group(()=>{c.shadowColor='rgba(8,28,20,'+k+')';c.shadowOffsetY=offset;c.shadowBlur=blur;fn()})
}
export function txt(s,x,y,px=38,face='Sans',color=ink,align='left',tracking=0,max=Infinity){
  if(!s)return 0
  const value=String(s)
  c.font=px+'px '+face
  c.letterSpacing=tracking+'px'
  c.textAlign=align;c.textBaseline='alphabetic'
  const n=c.measureText(value).width
  if(n>max+.1)throw Error('Too wide ('+n.toFixed(1)+' > '+max+') '+s)
  c.fillStyle=color;c.fillText(value,x,y)
  return n
}
export function textLines(strings,x,y,lh,px,face='Sans',color=ink,max=Infinity,align='left',tracking=0){
  return strings.map((s,i)=>txt(s,x,y+i*lh,px,face,color,align,tracking,max))
}
export function code(s,x,y,px=23,color=green,align='left',max=Infinity,space=1.6){
  return txt(s,x,y,px,'Code',color,align,space,max)
}
export function sticker(s,x,y,bg=lime,color=ink,px=25,pad=20){
  c.font=px+'px Code';c.letterSpacing='1px'
  const width=Math.ceil(c.measureText(s).width)+pad*2
  box(x,y,width,px+26,bg,8)
  txt(s,x+pad,y+px+9,px,'Code',color,'left',1)
  return width
}
export function tick(x,y,k,color=ink,weight=5){
  group(()=>{c.translate(x,y);c.scale(k,k);c.lineJoin='round';c.lineCap='round'
    c.beginPath();c.moveTo(-13,0);c.lineTo(-3,10);c.lineTo(15,-11)
    c.strokeStyle=color;c.lineWidth=weight;c.stroke()})
}
export function proofmark(x,y,k,fg=ink,bg=paper){
  layer(x,y,0,k,()=>{
    layer(-3,-1,-14,1,()=>box(-21,-14,42,28,null,4,fg,3))
    box(-16,-9,42,29,fg,4)
    stroke(-9,-1,14,-1,bg,2.4);stroke(-9,5,8,5,bg,2.4)
  })
}
export function hatch(x,y,W,H,color,step=21,weight=8){
  group(()=>{
    c.beginPath();c.rect(x,y,W,H);c.clip()
    for(let i=-H;i<W+H;i+=step)stroke(i+x,y+H,i+x+H*.63,y,color,weight)
  })
}
export function corner(x,y,size,color,sw=3){
  stroke(x-size,y,x+size,y,color,sw);stroke(x,y-size,x,y+size,color,sw)
}
export function corners(x,y,W,H,color=green,size=22,ext=10,sw=3){
  for(const side of [0,1])for(const up of [0,1]){
    const a=x+W*side,b=y+H*up,k=1-2*side,v=1-2*up
    stroke(a,b-v*ext,a,b+v*size,color,sw)
    stroke(a-k*ext,b,a+k*size,b,color,sw)
  }
}
export function mark(x,y,W,H,t,at,until,fg=lime){
  const a=smooth(t,at,.24)*(1-smooth(t,until-.3,.3))
  alpha(a,()=>{
    const gap=(1-a)*12
    box(x-gap,y-gap,W+gap*2,H+gap*2,null,10,fg,3.5)
    const pulse=(t-at)%1.6
    point(x-2,y,7,fg)
    alpha(1-pulse/1.6,()=>ring(x-2,y,8+pulse*20,fg,3))
  })
}
export function screen(id,look){
  layer(501,105,0,1,()=>{
    shadow(()=>box(0,0,1366,890,dark,13),.22,9,22)
    group(()=>{
      c.beginPath();c.roundRect(0,0,1366,890,13);c.clip()
      c.drawImage(shots[id],0,0)
    })
    look()
  })
}
export function mast(s,label,deep=false){
  const fg=deep?paper:ink,bg=deep?ink:paper,mini=deep?mist:muted
  proofmark(85,56,1.03,deep?lime:ink,bg)
  txt('Badgeproof',130,69,38,'Heavy',fg,'left',-1.6)
  code(label.toUpperCase(),1862,67,23,mini,'right')
  const y=1039
  code(tc(s.seconds),61,y+8,22,mini)
  stroke(166,y,1756,y,deep?'#366055':'#c3cebc',3)
  stroke(166,y,166+1590*s.seconds/(total/fps),y,deep?lime:green,5)
  code('02:12',1862,y+8,22,mini,'right')
}
