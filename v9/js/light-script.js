const {PI,sin,cos,min,max}=Math
const turn=2*PI
const unit=value=>max(0,min(value,1))

export function blessingLine(signals){
  const ratio=signals.windowProgress
  if(ratio==null||ratio>=.72)return ''
  if(ratio<.13)return signals.mood
  if(ratio<.235)return signals.personal.words
  if(ratio<1/3)return '云开一隙，愿光入怀。'
  if(ratio<.46)return '若愿，轻合双目。且听水声。'
  if(ratio<.58)return signals.personal.poem
  if(ratio<.69)return signals.prayer
  return '一灯还座，静候同声。'
}

export function lightScript(canvas,shot,signals){
  const ratio=signals.windowProgress
  if(ratio==null||ratio>.78)return
  const brush=canvas.getContext('2d')
  const energy=shot.energy||0
  const glow=unit((ratio-.09)/.36)
  const fade=unit(ratio/.065)*unit((.78-ratio)/.14)
  const tint=signals.personal.color
  const left=668+41*cos(shot.time*.18),base=423
  brush.save()
  brush.scale(canvas.width/1280,canvas.height/720)
  const light=brush.createRadialGradient(left,base,0,left,base,530)
  light.addColorStop(0,'#fff5b8')
  light.addColorStop(.19,'#ffb7547d')
  light.addColorStop(.55,tint+'44')
  light.addColorStop(1,'#ffe49900')
  brush.globalAlpha=fade*glow*(.39+energy*.36)
  brush.globalCompositeOperation='lighter'
  brush.fillStyle=light
  brush.fillRect(0,0,1280,720)
  for(let layer=0;layer<5;layer++){
    const radius=62+layer*21+sin(shot.time*.85+layer)*9+shot.bass*14
    brush.strokeStyle=layer%2?tint:'#ffe19e'
    brush.lineWidth=layer%2?1.2:1.9
    brush.globalAlpha=fade*glow*(.34+energy*.28)
    brush.beginPath()
    for(let step=0;step<=200;step++){
      const theta=step/200*turn
      const spread=radius*(1+.12*cos(8*theta+shot.time*.32+layer*.57))
      brush.lineTo(left+spread*cos(theta),base+spread*sin(theta))
    }
    brush.stroke()
  }
  const count=innerWidth<620?104:194
  for(let point=0;point<count;point++){
    const seed=point*2.399963
    const progress=(point*.613+shot.time*(.065+.009*(point%5)))%1
    const phase=seed+shot.time*.2
    const spread=(.38+.62*progress)*(236+156*sin(seed*8)+201*glow)
    const across=left+cos(phase)*spread
    const top=base+151-488*progress+64*cos(phase*6)
    const dark=progress+glow<.78
    const radius=dark?2.2+2.2*cos(seed):.85+1.8*shot.treble+1.1*(sin(phase)+1)
    brush.globalCompositeOperation=dark?'source-over':'lighter'
    brush.globalAlpha=fade*sin(PI*progress)*(dark?.67:.57)
    brush.fillStyle=dark?'#2b263c':point%4===0?tint:'#ffd790'
    brush.beginPath()
    brush.ellipse(across,top,radius,radius*(dark?2.2:1.25),phase,0,turn)
    brush.fill()
  }
  brush.restore()
}

export function narrator(music){
  const synth=window.speechSynthesis
  let previous='',speaking=false
  function stop(){
    if(speaking)synth?.cancel()
    speaking=false
  }
  function update(line,enabled){
    if(!line||!enabled||!music.enabled||music.paused)stop()
    if(previous===line)return
    previous=line
    if(!enabled||!line||!music.enabled||!synth||music.paused)return
    const voice=synth.getVoices().find(entry=>entry.localService&&/^zh[-_]CN/i.test(entry.lang))
    if(!voice)return
    stop()
    const phrase=new SpeechSynthesisUtterance(line)
    phrase.voice=voice
    phrase.lang=voice.lang
    phrase.rate=.85
    phrase.pitch=.89
    phrase.volume=music.volumes.effects*.7
    speaking=true
    phrase.onend=()=>{speaking=false}
    synth.speak(phrase)
  }
  return {stop,update}
}
