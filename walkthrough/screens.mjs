import {txt,code,enter,alpha,point,stroke,box,textLines,mark,sticker,screen,mast,
  clamp,smooth,ramp,ink,paper,green,muted,lime,white,amber,mist,blue} from './paper.mjs'
import {host,ella,jin,trace} from './evidence.mjs'

// Boxes are outside the text in each real screenshot. No simulated clicks.
const pages = {
  3:{
    file:'readings', title:['Two local','replies.'],
    top:'T01    /    B101', bottom:'Model rev. 547ea7e236',
    leads:[['The first prompt','chose B. The next','chose A.'],['Both point to','the accented','spelling.']],
    detail:'Same model, twice.',
    marks:[[.5,3.24,434,359,498,65],[3.30,5.8,434,508,498,66],[5.8,7.2,433,282,434,35]]
  },
  5:{
    file:'checks', title:['Reopen','the file.'],
    top:'VALIDATION', bottom:'sample/delivery.json',
    leads:[['All 589 cells match','ledger.tsv and','evidence.tsv.'],['An invalid choice','and a damaged','workbook both','failed the checks.']],
    detail:'30 rows per sheet',
    marks:[[.5,3.54,429,485,481,151],[3.68,7.2,429,637,500,126,amber]]
  },
  6:{
    file:'proof', title:['The host','gets Á.'],
    top:'T01    /    B101',bottom:'sample/review.html',
    leads:[['Check the request,','member ID and','actual lettering.'],['Add this proof.','Leave the speaker’s','badge alone.']],
    detail:'32 pt  /  one line',
    marks:[[.24,2.0,41,266,328,137],[2.05,3.7,926,327,383,68],[3.8,5.53,464,362,412,271],[5.6,7.2,1132,726,156,66]]
  },
  7:{
    file:'longname',title:['Every','letter fits.'],
    top:'T15    /    B114',bottom:'sample/review.html',
    leads:[['At 30 pt, the full','name fits in two','lines.'],['Check the hyphen.','Add this proof','to the sheet.']],
    detail:ella.layout.width.toFixed(1)+' of 78 mm',
    marks:[[.3,2.18,926,321,382,74],[2.26,4.30,602,664,311,41],[4.42,5.74,482,447,377,104],[5.82,7.2,1130,723,160,72]]
  },
  8:{
    file:'sheet',title:['Start in','slot four.'],
    top:'T01    +    T15',bottom:'sample/review.html',
    leads:[['Three spots on','this sheet have','already been used.'],['Place the two','replacements.','Save as SVG.']],
    detail:'2 inserts  /  1 page',
    marks:[[.35,2.15,688,236,305,47],[2.18,4.52,683,337,216,54],[4.55,5.75,326,373,332,226,ink],[5.76,7.2,685,529,197,63]]
  },
  10:{
    file:'conflict',title:['Same B.','New name.'],
    top:'T19    /    B118',bottom:'sample/review.html',alert:true,
    leads:[['Both replies say B.','Reversing the list','changes what','B points to.'],['The second B is','for the brochure.','Hold the ticket.']],
    detail:'No insert created',
    marks:[[.46,3.0,923,320,389,76,amber],[3.04,5.41,924,462,383,111,amber],
      [5.51,7.63,425,319,491,250,amber],[7.73,9.6,426,619,470,105,amber]]
  }
}
export function screenshot(s) {
  const a=pages[s.i], t=s.local, accent=a.alert?amber:lime
  const second=s.duration*.48
  screen(a.file,()=>{
    for(const [start,end,x,y,w,h,color] of a.marks)mark(x,y,w,h,t,start,end,color)
  })
  enter(t,0,()=>sticker(a.top,64,183,accent,ink,24,18))
  enter(t,.10,()=>{
    textLines(a.title,58,347,86,77,'SerifTitle',ink,415,'left',-3.1)
    stroke(65,491,439,491,muted,1.5)
  })
  for (const i of [0,1]) {
    const show=i?smooth(t,second+.04,.32):1-smooth(t,second-.22,.23)
    alpha(show,()=>enter(t,.21,()=>{
      textLines(a.leads[i],65,579+(1-show)*(i?14:-14),50,39,'Sans',ink,398,'left',-.58)
    }))
  }
  enter(t,.82,()=>{
    txt(a.detail,65,858,32,'Bold',ink,'left',-.4,406)
    code(a.bottom,65,924,22,muted,'left',406,.15)
  })
}
