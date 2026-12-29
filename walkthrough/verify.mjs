// Compare the actual encoded file with the script and independently rendered samples.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {execFileSync,spawnSync} from 'node:child_process'
import {draw} from './film.mjs'
import {total,scenes,fps,transcript} from './sequence.mjs'
const dest=resolve(process.argv[2]||'.')
const film=join(dest,'Badgeproof.mp4')
const info=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams','-show_chapters',film]))
const [v,a,sub]=info.streams
assert.deepEqual([v.codec_name,+v.nb_frames,+v.duration,v.width,v.height,v.pix_fmt,v.avg_frame_rate],
  ['h264',total,total/fps,1920,1080,'yuv420p','25/1'])
assert.deepEqual([a.codec_name,+a.duration,+a.sample_rate,a.channels],['aac',total/fps,48000,2])
assert.deepEqual([sub.codec_name,sub.tags.language],['mov_text','eng'])
assert.equal(info.chapters.length,scenes.length)
for(const [i,k] of info.chapters.entries()){
  assert.equal(k.tags.title,scenes[i].name)
  assert.equal(+k.start_time,scenes[i].first/fps)
  assert.equal(+k.end_time,(scenes[i].first+scenes[i].length)/fps)
}
const common=['-loglevel','error','-nostdin','-threads','4','-i',film]
const captions=execFileSync('ffmpeg',[...common,'-map','0:s:0','-f','webvtt','-'],{encoding:'utf8'})
const norm=text=>text.trim().replace(/\r\n/g,'\n').replace(/\b00:(\d\d:\d\d\.\d\d\d)\b/g,'$1')
assert.equal(norm(captions),norm(transcript()))
assert.equal(norm(readFileSync(join(dest,'Badgeproof.vtt'),'utf8')),norm(transcript()))
console.log(info.chapters.length,'chapter boundaries and titles,',captions.split('-->').length-1,'complete descriptions')
const out=spawnSync('ffmpeg',['-nostdin','-hide_banner','-xerror','-threads','4','-i',film,'-map','0:v','-map','0:a',
 '-vf','blackdetect=d=0.15:pic_th=0.96','-af','silencedetect=n=-60dB:d=1.0,ebur128=peak=true','-f','null','-'],
 {encoding:'utf8',maxBuffer:2**24,windowsHide:true})
if(out.error||out.status!==0)throw Error(out.error||out.stderr.slice(-500))
assert.doesNotMatch(out.stderr,/black_start:|silence_start:/)
const summary=out.stderr.slice(out.stderr.lastIndexOf('Summary:'))
const loudness=Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)[1])
const peak=Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)[1])
assert.ok(loudness>=-21&&loudness<=-19&&peak<=-1)
console.log('Decoded movie. Loudness',loudness,'LUFS. Peak',peak,'dBTP.')
const frames=scenes.flatMap(s=>[.28,.78].map(f=>s.first+Math.round(s.length*f)))
frames.push(total-1)
let worst=0
const bytes=1920*1080*4
const opts={maxBuffer:bytes*6}
for(let pos=0;pos<frames.length;pos+=5){
  const picks=frames.slice(pos,pos+5)
  const seek=picks[0]/fps
  const expression=picks.map(i=>'eq(n\\,'+(i-picks[0])+')').join('+')
  const data=execFileSync('ffmpeg',['-ss',String(seek),...common,'-map','0:v:0','-vf',
    'select='+expression,'-fps_mode','passthrough','-frames:v',String(picks.length),
    '-c:v','rawvideo','-pix_fmt','rgba','-threads','2','-f','rawvideo','-'],opts)
  assert.equal(data.length,bytes*picks.length)
  for(const [k,i] of picks.entries()){
    const sample=draw(i).data()
    let sum=0,n=0
    for(let p=0;p<bytes;p+=4*17){
      for(let ch=0;ch<3;ch++){
        const diff=sample[p+ch]-data[bytes*k+p+ch]
        sum+=diff*diff;n++
      }
    }
    const error=Math.sqrt(sum/n)
    assert.ok(error<8,'Frame '+i+' RMS error '+error)
    worst=Math.max(worst,error)
  }
}
console.log(frames.length,'sampled frames compared, max RMS channel error',worst.toFixed(2),'of 255')
