const pitches=[261.63,293.66,329.63,392,440,523.25,587.33,659.25,783.99,880]
const stems='甲乙丙丁戊己庚辛壬癸'
const roots=[329.63,659.25,392,783.99,261.63,523.25,293.66,587.33,220,440]
const marketBars=[
  '0235-432','13-2123-','2456-545','32-1012-',
  '3578-765','46-5354-','2354321-','03-50---'
]
const bass=[0,3,4,0,2,4,3,0]
const partials=[
  [1,1,6.6,0,-.12],[1.0028,.32,5.5,.006,.22],
  [2.011,.38,3.5,.002,.14],[2.017,.14,2.8,.008,-.35],
  [2.713,.2,2.1,0,-.18],[4.136,.115,1.24,.001,.32],[5.424,.055,.42,0,0],
  [.999,.14,5.8,.076,-.74],[1.004,.095,5.2,.143,.78],[2.006,.064,3.8,.218,-.38]
]

export function rootFor(stem) {
  return roots[stems.indexOf(stem?.[0])]??roots[0]
}

export function fade(param,target,now,duration) {
  const current=param.value
  if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now)
  else param.cancelScheduledValues(now)
  param.setValueAtTime(current,now)
  param.linearRampToValueAtTime(target,now+duration)
}

export function instrument(context,destination) {
  const voices=new Set()
  function note(pitch,volume,start,length,pan=0,attack=.008,type='sine') {
    if(!(volume>0))return
    const tone=context.createOscillator()
    const gain=context.createGain()
    const stereo=pan&&context.createStereoPanner?.()
    tone.type=type
    if(Array.isArray(pitch)) {
      tone.frequency.setValueAtTime(pitch[0],start)
      for(const [offset,hz] of pitch.slice(1))tone.frequency.exponentialRampToValueAtTime(hz,start+offset)
    } else tone.frequency.value=pitch
    const end=start+length
    gain.gain.value=0
    gain.gain.setValueAtTime(0,start)
    gain.gain.linearRampToValueAtTime(volume,start+attack)
    gain.gain.exponentialRampToValueAtTime(volume*.001,end-.008)
    gain.gain.linearRampToValueAtTime(0,end)
    tone.connect(gain)
    if(stereo) {
      stereo.pan.value=pan
      gain.connect(stereo).connect(destination)
    } else gain.connect(destination)
    const voice={tone,gain}
    voices.add(voice)
    tone.onended=()=>{
      voices.delete(voice)
      tone.disconnect()
      gain.disconnect()
      if(stereo)stereo.disconnect()
    }
    tone.start(start)
    tone.stop(end)
  }
  function stop(seconds=.08) {
    const now=context.currentTime
    for(const {tone,gain} of voices) {
      fade(gain.gain,0,now,seconds)
      tone.stop(now+seconds)
    }
    voices.clear()
  }
  function bell(hz,volume,start,scale=1) {
    const level=volume*.72/Math.sqrt(1+voices.size/32)
    for(const [ratio,power,length,delay,pan] of partials) {
      note(hz*ratio,level*power,start+delay,length*scale,pan,delay>.05?.045:.008)
    }
  }
  function gong() {
    const now=context.currentTime
    const strength=1/Math.sqrt(1+voices.size/18)
    for(const [hz,power,length,delay,pan] of [
      [110,.13,9.6,.015,-.08],[110.48,.054,8.5,.054,.16],
      [220.76,.077,6.9,0,.08],[221.55,.028,6.3,.083,-.32],
      [296.4,.032,4.6,.012,-.18],[451.3,.019,3.2,0,.31],
      [664.5,.009,1.8,.008,-.23],[109.82,.021,7.4,.18,-.6],
      [220.4,.015,6.1,.27,.64]
    ]) {
      note([hz*1.012,[.24,hz]],power*strength,now+delay,length,pan,hz<200?.088:.026)
    }
    note([185,[.12,92]],.038*strength,now,.45,0,.012)
  }
  function drum(volume,accent,start) {
    note([accent?218:290,[.083,accent?84:138]],volume,start,.5,0,.005,'triangle')
  }
  function pluck(hz,volume,start,length,pan) {
    note([hz*1.006,[.052,hz]],volume,start,length,pan)
    note(hz*2.002,volume*.34,start,length*.54,-pan,.004)
    note(hz*3.012,volume*.15,start,length*.28,pan,.003)
  }
  function motif(notes,root) {
    stop()
    const now=context.currentTime
    ;[...notes].forEach((digit,index)=>{
      const beat=index%4
      const at=now+Math.floor(index/4)*2.03+[0,.39,.81,1.4][beat]
      const hz=pitches[Number(digit)]*root
      bell(hz,beat===0?.064:.05,at,.52)
      if(!beat)pluck(hz/2,.036,at,1.7,-.16)
    })
  }
  function incense() {
    stop()
    const now=context.currentTime
    bell(261.63,.076,now,.86)
    for(const [offset,degree,length] of [
      [0,0,2.8],[.66,3,2.3],[1.32,5,2.4],[2.3,6,2.2],[2.66,7,2.65],
      [3.66,5,2.55],[4.32,3,2.15],[4.96,8,2.65],[5.66,6,2],[6.24,5,1.76]
    ])pluck(pitches[degree],.06,now+offset,length,degree%2?.24:-.24)
    note(130.815,.052,now,5.6,0,.46)
    note(196,.043,now+2,4.8,.25,.52)
    note(261.63,.055,now+4.96,3.04,-.15,.35)
    note(130.815,.047,now+5.66,2.34,0,.26)
  }
  function marketBeat(step,at) {
    const bar=Math.floor(step/8)
    const beat=step%8
    const digit=marketBars[bar][beat]
    if(digit!=='-')pluck(pitches[Number(digit)],beat%2?.097:.13,at,beat%2?.48:.85,.22)
    if(beat===0||beat===4) {
      pluck(pitches[bass[bar]]/(beat?2:4),.116,at,1.12,-.2)
      drum(beat?.046:.082,true,at)
    }
    if(beat===2||beat===6)note([1080,[.04,760]],.026,at,.125,-.38,.003,'triangle')
    if(beat===7&&bar%2===0)pluck(pitches[3],.047,at+.117,.31,-.48)
  }
  function stream(at) {
    const side=Math.random()*.9-.45
    for(let index=0;index<7;index++) {
      const hz=370+Math.random()*760
      const start=at+index*.092+Math.random()*.07
      note([hz,[.045,hz*1.32]],.04+Math.random()*.068,start,.21,side+Math.random()*.28,.012)
      note(hz*1.84,.018,start,.104,side,.006)
    }
  }
  function call(at,night) {
    const side=Math.random()*1.4-.7
    const base=night?3050+Math.random()*650:1450+Math.random()*510
    if(night) {
      for(let index=0;index<5;index++) {
        note([base,[.059,base*1.07]],.045,at+index*.109,.096,side,.022)
      }
    } else {
      for(const [offset,ratio] of [[0,1],[.21,1.16],[.52,.93]]) {
        const hz=base*ratio
        note([hz,[.074,hz*1.39],[.165,hz*1.12]],.105,at+offset,.23,side,.038)
      }
    }
  }
  return {bell,gong,drum,motif,incense,marketBeat,stream,call,stop}
}
