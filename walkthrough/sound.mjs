// An original stereo score for a soft electric piano, plucked bass and tuned wooden keys.
// All waveforms, percussion and paper sounds are generated here, without samples.
import {existsSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fps,total,scenes} from './sequence.mjs'

const root=resolve(process.argv[2]||'render')
const filename=n=>join(root,n)
const sr=48000, count=sr*total/fps, beat=.60, tau=Math.PI*2
const L=new Float32Array(count),R=new Float32Array(count)
let seed=27937
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rate=midi=>440*2**((midi-69)/12)
const env=(t,fade)=>Math.min(1,t/fade)
function put(at,len,vel,pan,sample){
  const start=Math.round(at*sr)
  const g1=Math.sqrt(.5-pan*.5)*vel,g2=Math.sqrt(.5+pan*.5)*vel
  const last=Math.min(Math.ceil(len*sr),count-start)
  for(let j=0;j<last;j++){
    if(j+start<0)continue
    const v=sample(j/sr)*Math.min(1,(last-j)/550)
    L[start+j]+=v*g1;R[start+j]+=v*g2
  }
}
function piano(at,note,gain=.11,pan=0,len=1.53){
  const hz=rate(note)*tau
  put(at,len,gain,pan,t=>{
    const p=t*hz
    const m=.95*Math.exp(-7*t)*Math.sin(p*2.002)+.22*Math.exp(-21*t)*Math.sin(5*p)
    return env(t,.008)*Math.exp(-2.55*t)*(
      Math.sin(p+m)+.33*Math.sin(p*1.003)+.24*Math.sin(2*p+m)*Math.exp(-2.25*t))
  })
}
function bass(at,note,gain=.19,hold=.97){
  const hz=rate(note)*tau
  put(at,hold,gain,0,t=>{
    const p=hz*t+.85*(1-Math.exp(-38*t))
    return env(t,.009)*Math.exp(-3.8*t)*(.91*Math.sin(p)+.32*Math.sin(2*p)+.105*Math.sin(3*p))
  })
}
function wood(at,note,gain=.12,pan=.2){
  const hz=rate(note)*tau
  put(at,.79,gain,pan,t=>{
    const x=t*hz
    return env(t,.003)*(Math.exp(-6.4*t)*Math.sin(x)+.29*Math.exp(-25*t)*Math.sin(3.015*x)
        +.16*Math.exp(-38*t)*Math.sin(4.18*x))
  })
}
function brush(at,len=.09,gain=.042,pan=-.2,soft=1){
  let a=0,b=0
  put(at,len,gain,pan,t=>{
    const x=rand()*2-1
    a+=((.48/soft)*(x-a));b+=.075*(a-b)
    return (a-b)*env(t,.004)*Math.exp(-4.3*t/len)
  })
}
function tap(at,low=false,level=.1){
  const f=low?64:186
  put(at,.25,level,.02,t=>env(t,.002)*Math.exp(-t*(low?18:39))*Math.sin(
    tau*f*t+(low?6.8:2.4)*(1-Math.exp(-57*t))))
  if(!low)brush(at,.075,.086,.3,1.25)
}
function page(at){
  brush(at,.36,.048,-.45,1.7)
  brush(at+.08,.23,.048,.48)
  tap(at+.32,false,.10)
}
const types={
  d:[38,57,61,64,66], b:[35,57,59,62,66], em:[40,55,59,62,66],
  g:[31,54,59,62,69], a:[33,55,59,61,66], f:[37,52,57,61,64],
  gs:[43,54,57,59,62], e:[40,56,59,62,66], ds:[38,54,57,59,64]
}
const progression=(
 'd f g a d b em a '+
 'g f em a d b em a '+
 'd g f b em a g a '+
 'd f g gs b f em a '+
 'g f em b em a ds g '+
 'd f b a g f em a '+
 'g b em a d gs d').split(' ')
if(progression.length!==55)throw Error('Unexpected score length')
const melody=[
  [[0,69],[.78,73],[1.5,76],[2.58,74]],[[.55,69],[1.58,66],[3.03,64]],
  [[.05,66],[1.55,69],[2.08,71],[2.8,69]],[[1.07,64],[2.45,61]],
  [[.12,74],[1.52,69],[2.03,66],[3.03,64]],[[.29,62],[1.06,64],[1.53,66],[2.51,69]],
  [[.6,67],[1.5,66],[2.47,64]],[[1,61],[2.04,64],[2.78,69]]
]
for(const [i,id] of progression.entries()){
  const t=i*4*beat,[low,...notes]=types[id]
  const quiet=(i>=32&&i<37)||(i>=47&&i<50)
  const kick=i>=3&&i<53&&!quiet
  const amt=quiet?.67:1
  const rhythm=(i%4===0||i===54)?[0,2.55]:i%3===0?[0,1.64,3.14]:[0,1.58,2.8]
  for(const [part,start] of rhythm.entries()){
    if((quiet||i>=53)&&part>0)break
    for(const [v,n] of notes.entries()){
      const instant=t+start*beat+v*.010+(rand()-.5)*.014
      piano(instant,n,amt*(part?.042:.067)*(.88+.18*rand()),-.43+.25*v,part?.8:1.5)
    }
  }
  bass(t+.013,low,.155*amt,1.2)
  if(kick){
    bass(t+beat*2.08,i%3===2?low+7:low+12,.094,.60)
    if(i%2===0)bass(t+beat*3.54,low+7,.065,.29)
    tap(t,true,.13)
    tap(t+2*beat,true,.096)
    tap(t+beat*1.016,false,.078);tap(t+beat*3.02,false,.084)
    for(let j=0;j<8;j++)brush(t+(j*.5+(j%2?.062:0))*beat,.134,j%2?.046:.019,j%2?.39:-.5)
  }
  if(!(i%4===3||[13,17,22,27,37,46].includes(i))&&i<52&&!quiet){
    const phrases=i>30?melody[(i+4)%8]:melody[i%8]
    for(const [j,[pos,note]] of phrases.entries()){
      if(i>6&&i<33&&j===1)continue
      if([13,16,25,28,36].includes(i)&&j>=2)break
      const at=t+pos*beat+.008*rand()
      if(i<4||i>=40||i%2===0)wood(at,note,.104+.012*rand(),-.23+j*.12)
      else piano(at,note,.075,.22,.95)
    }
  }
}
for(const i of [1,4,10,14])page(scenes[i].first/fps)
for(const [i,offset,note] of [
  [1,3.43,66],[1,3.75,69],[2,1.66,74],[2,5.29,74],[4,2.53,69],
  [4,4.65,71],[4,6.59,74],[5,3.83,62],[6,5.76,66],[7,5.87,69],
  [8,5.88,74],[9,3.74,66],[10,3.20,62],[10,5.66,59],[10,7.89,57],
  [11,5.51,71],[12,5.33,69],[13,1.52,62],[13,3.84,62],[14,1.6,74]
]){
  const a=scenes[i].first/fps+offset
  wood(a,note,.064,.28);brush(a,.14,.032,-.1)
}
for(let i=0;i<8;i++)brush(scenes[12].first/fps+.76+i*.52,.07,.066,-.42+i*.12)
for(const [i,n] of [69,73,76,74,71,69,66,64,62].entries()){
  wood(124.82+[0,.49,.89,1.35,2.35,2.92,3.6,4.12,4.78][i],n,.122,.22)
}
// Short crossed reflections soften the hard transients without sustaining the ticks.
const d1=Math.round(sr*.161),d2=Math.round(sr*.228)
let lp=0,rp=0,peak=0
for(let i=0;i<count;i++){
  if(i>d2){
    lp+=.19*(L[i-d2]-lp);rp+=.19*(R[i-d1]-rp)
    R[i]+=.165*lp;L[i]+=.148*rp
  }
  const fade=Math.min(1,i/(sr*.04),(count-i)/(sr*1.4))
  L[i]*=fade;R[i]*=fade
  peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]))
}
if(!(peak>.01&&peak<3))throw Error('Unexpected peaks')
const gain=.79/peak
for(let i=0;i<count;i++){L[i]*=gain;R[i]*=gain}
const interleaved=new Float32Array(2*count)
for(let i=0;i<count;i++){interleaved[2*i]=L[i];interleaved[2*i+1]=R[i]}
const raw=filename('score.f32')
writeFileSync(raw,Buffer.from(interleaved.buffer))
function ff(args){
  const out=spawnSync('ffmpeg',['-nostdin','-hide_banner','-n',...args],{encoding:'utf8',windowsHide:true})
  if(out.error||out.status!==0)throw Error(out.error||out.stderr.slice(-800))
  return out.stderr
}
const src=['-f','f32le','-ar',String(sr),'-ac','2','-i',raw]
const stats=ff([...src,'-af','loudnorm=I=-20:TP=-1.6:LRA=9:print_format=json','-f','null','-'])
const m=JSON.parse(stats.slice(stats.lastIndexOf('{'),stats.lastIndexOf('}')+1))
const adj=Math.min(-20-Number(m.input_i),-1.8-Number(m.input_tp))
console.log('Score loudness',m.input_i,'LUFS. True peak',m.input_tp,'dBTP. Gain',adj.toFixed(2),'dB.')
if(!existsSync(filename('silent.mp4')))throw Error('Make the silent render first')
ff(['-loglevel','error','-i',filename('silent.mp4'),...src,
  '-i',filename('Badgeproof.vtt'),'-f','ffmetadata','-i',filename('timeline.txt'),
  '-map','0:v:0','-map','1:a:0','-map','2:s:0','-map_metadata','3','-map_chapters','3',
  '-af','volume='+adj.toFixed(2)+'dB','-c:v','copy','-c:a','aac','-b:a','128k','-ar',String(sr),
  '-c:s','mov_text','-metadata:s:s:0','language=eng','-metadata:s:s:0','title=English descriptions',
  '-disposition:s:0','0','-movflags','+faststart',filename('Badgeproof.mp4')])
console.log('Wrote Badgeproof.mp4')
