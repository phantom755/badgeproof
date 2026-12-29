// All outputs are written to a new work directory. This renderer never contacts a service.
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {createCanvas} from '@napi-rs/canvas'
import {total,scenes,transcript,fps} from './sequence.mjs'
import {draw} from './film.mjs'

const dir=fileURLToPath(new URL('../',import.meta.url))
const root=resolve(process.argv[2]||'render')
const mode=process.argv[3]||'full'
if(!['video','preview','full'].includes(mode))throw Error('mode must be video, preview or full')
const run=(exe,args,o={})=>execFileSync(exe,args,{stdio:'inherit',...o})
run(process.execPath,['portability/compare.mjs'],{cwd:dir})
if(existsSync(root))throw Error('Supply a fresh directory as the first argument')
mkdirSync(root,{recursive:true})
writeFileSync(join(root,'Badgeproof.vtt'),transcript())
const chapterText=';FFMETADATA1\ntitle=Badgeproof — Which Alex needs the accent?\nartist=phantom755\n'
  +scenes.map(s=>'[CHAPTER]\nTIMEBASE=1/1000\nSTART='+s.first*40+'\nEND='+(s.first+s.length)*40+'\ntitle='+s.name+'\n').join('')
writeFileSync(join(root,'timeline.txt'),chapterText)
const overview=createCanvas(1440,5*270)
for(const s of scenes){
  const image=draw(s.first+Math.floor(s.length*.78))
  overview.getContext('2d').drawImage(image,(s.i%3)*480,Math.floor(s.i/3)*270,480,270)
}
writeFileSync(join(root,'overview.png'),overview.toBuffer('image/png'))
writeFileSync(join(root,'poster.jpg'),draw(116).toBuffer('image/jpeg',94))
if(mode==='preview')process.exit(0)
const movie=join(root,'silent.mp4')
const encoder=spawn('ffmpeg',[
  '-loglevel','error','-n','-f','rawvideo','-pix_fmt','rgba','-framerate',String(fps),'-s','1920x1080','-i','pipe:0',
  '-vf','scale=out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p',
  '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-an',
  '-c:v','libx264','-threads','5','-preset','medium','-crf','17','-g','60','-movflags','+faststart',movie
],{stdio:['pipe','inherit','inherit'],windowsHide:true})
const status=once(encoder,'close')
let pipeError
encoder.stdin.on('error',e=>{pipeError=e})
try{
  for(let i=0;i<total;i++){
    if(pipeError)throw pipeError
    const data=draw(i).data()
    if(data.length!==1920*1080*4)throw Error('Expected RGBA bytes')
    await new Promise((done,fail)=>encoder.stdin.write(data,e=>e?fail(e):done()))
    if(i%300===299)console.log(i+1,'/',total,'frames encoded')
  }
}finally{encoder.stdin.end()}
if((await status)[0]!==0)throw Error('FFmpeg did not encode the video')
if(mode==='full')await import('./sound.mjs')
