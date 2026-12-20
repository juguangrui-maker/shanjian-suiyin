import * as T from './three.module.js'
import { makeHall, throne, altar } from './hall.js'
import { createScore,movements,seasons } from './score.js'

import { viewCard } from './invitation.js'
import { describe,wishes,counselByMood,counselByWish } from './destiny.js'

const stageLines = ['听见铃的起音','让肩慢慢松下来','跟着余音，轻轻呼气','此刻不赶路','想起一个牵挂的人','把祝愿留给他','最后一声，留给自己']
const tones = [392,440,523.25,587.33,659.25,523.25,392]
const titles = ['春生','夏长','秋收','冬藏']
const bowLines = ['一拜 · 敬岁','二拜 · 感念','三拜 · 祈安']
const ease = amount=>T.MathUtils.smoothstep(amount,0,1)
const clamp = amount=>T.MathUtils.clamp(amount,0,1)

export function createCeremony(ui,music,finish) {
  const scene = new T.Scene()
  const hall = makeHall(scene)
  let age,phase,seat,player,lamb,short,clock,bows,chimes,chapter,season,answered,notice
  let route,travel,ringTime,showFace,paused,placed
  let score,speed,visual,visualProgress,visualBell,ticketInfo,personal,mark,dim,windowProgress
  let mood=0,wish=0,answeredLight=false
  const card=document.querySelector('#card')
  card.onclick=()=>viewCard(personal)
  const skip=document.querySelector('#nextChapter')
  skip.onclick=()=>{if(!paused && score && phase==='performance')score.next()}
  function speak(title,words) {
    ui.cue(title,'提灯人「'+words+'」')
  }
  function start(next) {
    phase = next
    skip.hidden = next!=='performance'||!score
    age = 0
    document.body.dataset.phase = next
    ui.action()
    ui.meter()
  }
  function prepare(guest,pet,ticket) {
    ticketInfo=ticket
    personal=ticket.attuned
    mood=wish=0
    dim=1
    windowProgress=null
    answeredLight=false
    card.hidden=false
    card.innerHTML='<small>丁未 · '+personal.day+'日 / '+personal.tone+'音</small>'+describe(personal)
    card.style.setProperty('--glow',personal.color)
    player = guest
    lamb = pet
    seat = ticket.seat
    short = ticket.length===0
    speed = ticket.length===3?10:1
    score = ticket.length>=2?createScore(music,speed,enterChapter,complete):null
    notice = ticket.notice
    route = hall.prepare(seat,ticket.classic,player)
    mark=hall.attune(personal)
    hall.seal(ticket.completed)
    scene.add(player,lamb)
    player.position.set(0,.022,7)
    player.rotation.y = Math.PI
    bows = chimes = chapter = clock = season = 0
    answered = showFace = paused = placed = false
    ringTime = -10
    visualBell = -10
    visual = 'intro'
    visualProgress = 0
    start('entry')
    speak('丁未 · 提灯迎岁',ticket.written?'树下那盏灯，已经先你一步到了。':'岁灯为你而明。入此门，不必忧惧。')
    music.bell(329.63)
    travel = Math.max(2.8,route.length/3.7)
  }
  function soundBell(tone) {
    visualBell=clock
    music.bell(tone)
    hall.chime(clock)
  }
  function meet() {
    start('bell')
    speak(describe(personal),personal.words)
    ui.action('鸣本命铃 · '+personal.tone+'音',()=>{
      if(paused||phase!=='bell')return
      music.chime()
      hall.chime(clock)
      start('salute')
      speak('闻音 · '+personal.day+'日','以此一音，向岁君问安。')
    })
  }
  function ask(){
    if(phase!=='intention'||paused)return
    ui.intention((current,prayer)=>{
      if(phase!=='intention'||paused)return
      mood=current
      wish=prayer
      start('answer')
      speak('寄愿 · '+wishes[wish],counselByMood[mood])
      hall.offer(clock,'wish',player.position)
      music.chime()
    })
  }
  function invite() {
    start('incense')
    speak('香案 · 上香','请从近处的香筒取香，轻轻放入炉中。')
    ui.action('上香',()=>{
      if(phase!=='incense' || paused) return
      start('offering')
      music.incense()
      speak('奉香','一炷清芬，愿与山中灯火相闻。')
    })
  }
  function offerIncense(progress) {
    const turn = ease((progress-.33)/.17)
    const retreat = ease((progress-.76)/.24)
    player.rotation.y = T.MathUtils.lerp(altar.take,altar.place,turn)
    player.rotation.y = T.MathUtils.lerp(player.rotation.y,Math.PI,ease((progress-.73)/.13))
    player.position.z = T.MathUtils.lerp(altar.z,-.5,retreat)
    if(!placed && progress>=.62) {
      placed = true
      hall.ignite(clock)
      music.bell(440,.055)
      speak('一缕青烟','请退回毯心，随我行三拜。')
    }
    if(progress===1) ready()
  }
  function ready() {
    start('respect')
    speak(['岁序初开','灯照来路','人间安好'][bows],['一拜，向这一年郑重问好。','二拜，感谢陪你走过四季的人。','三拜，愿新岁里彼此有照应。'][bows])
    ui.action(bowLines[bows],()=>{
      if(phase!=='respect' || paused) return
      start('bow')
      music.bell([329.63,392,493.88][bows])
    })
  }
  function seating(delta) {
    const ratio = ease(age/travel)
    const direction = route.place(ratio,player.position)
    const heading = ratio>.94 ? Math.atan2(-seat.x,throne.z-seat.z) : direction
    const gap = heading-player.rotation.y
    player.rotation.y += Math.atan2(Math.sin(gap),Math.cos(gap))*(1-Math.exp(-delta*12))
    if(age>=travel) {
      player.rotation.y = heading
      start('settle')
      speak('安坐 · '+seat.label,'就坐在这里。听我起铃。')
    }
    return ratio
  }
  function follow(delta,progress,seated,walking) {
    const side = seat.x>0?-1:1
    let heading = Math.PI
    if(phase==='guide') {
      const step = progress*route.length
      const join = ease((step-.87)/.94)
      const settle = ease((step-route.length+.84)/.84)
      const direction = route.place(Math.max(0,step-1.8)/route.length,lamb.position)
      lamb.position.x = T.MathUtils.lerp(T.MathUtils.lerp(1.1,lamb.position.x,join),seat.x+side*.92,settle)
      lamb.position.z = T.MathUtils.lerp(T.MathUtils.lerp(-1.28,lamb.position.z,join),seat.z-.6,settle)
      const target = settle>.3 ? Math.atan2(-seat.x,throne.z-seat.z)+side*.6 : join<.5?-Math.PI/2:direction
      const gap = target-lamb.rotation.y
      heading = lamb.rotation.y+Math.atan2(Math.sin(gap),Math.cos(gap))*(1-Math.exp(-delta*11))
      walking = step>.87
    } else if(seated) {
      lamb.position.set(seat.x+side*.92,.041,seat.z-.6)
      heading = player.rotation.y+side*.6
    } else {
      const waiting = phase==='entry'?Math.max(-1.28,player.position.z+.84):-1.28
      const stepBack=phase==='offering'?ease(progress/.19)*(1-ease((progress-.52)/.32)):0
      lamb.position.set(1.1,.041,waiting+stepBack*1.42)
      walking = walking && waiting>-1.28
    }
    lamb.position.y = .041
    lamb.rotation.y = heading
    lamb.userData.pose(clock,walking?'walk':'sit',1)
  }
  function offer(kind) {
    const details={
      ring:['与众人合铃','一声相应','听，远近的铃声汇成一条河。',587.33],
      release:['随水放下','水流花自静','剩下的，留到明天。',392],
      wish:['为他点灯','灯已点亮','愿这份惦念，照见归路。',493.88]
    }
    const [label,title,line,pitch]=details[kind]
    if(kind==='ring')soundBell(392)
    ui.action(label,()=>{
      if(paused || music.song.paused || phase!=='performance')return
      hall.offer(clock,kind,player.position)
      if(kind==='ring') {
        answered=true
        ringTime=clock
        music.chime()
      }
      ui.action()
      speak(title,line)
      soundBell(pitch)
    })
  }
  function enterChapter(movement,index) {
    visual=['intro','listen','ring','release','wish','season','finish'][index]
    visualProgress=index/movements.length
    windowProgress=index===1?0:null
    ui.action()
    skip.textContent=index===movements.length-1?'礼成':'下一章'
    speak(movement.title,movement.line||('这一年，'+notice))
    if(index===0 || index===6)soundBell(329.63)
    if(movement.offer)offer(movement.offer)
    season=-1
  }
  function beginMusic() {
    start('performance')
    visual='listen'
    visualProgress=0
    windowProgress=0
    if(score)return score.next()
    chapter = 0
    speak('太岁赐福 · 借月续灯',personal.poem)
    music.play('taisui')
  }
  function nextSeason() {
    windowProgress=null
    start('season')
    visual='season'
    hall.setSeason(season)
    speak('岁音 · '+titles[season],['慢慢长出第一片叶。','有光的时候，就向光舒展。','把今天的收获带回家。','静下来，听雪落在帐顶。'][season])
    music.play(seasons[season])
  }
  function complete() {
    visual='finish'
    visualProgress=1
    if(music.current)music.stop()
    windowProgress=null
    start('finish')
    speak('礼成 · 岁岁安和',answered?'多谢你应铃。我提灯送你归山。':'静听也是相伴。请收下这枚岁音符。')
    ui.action('领福袋 · 收符归山',finish)
    soundBell(523.25)
  }
  function advance() {
    if(phase==='finish')return
    const {song}=music
    const second = song.currentTime
    if(song.paused && !song.ended) return
    if(phase==='quiet') {
      visualProgress=second/30
      if(second>=1+chimes*4 && chimes<7) {
        soundBell(tones[chimes])
        speak('静心 · '+ '一二三四五六七'[chimes]+'声',stageLines[chimes])
        chimes++
      }
      ui.meter('闻铃　'+chimes+' / 7　·　'+Math.min(30,Math.floor(second))+'″',second/30)
      if(second>=30 && chimes===7) beginMusic()
    } else if(phase==='performance') {
      if(score) {
        const segment=score.update()
        if(!segment)return
        const {index,ratio}=segment
        visualProgress=(index+ratio)/movements.length
        windowProgress=index===1?ratio:null
        if(segment.season>=0 && season!==segment.season) {
          season=segment.season
          hall.setSeason(season)
          speak('岁音 · '+titles[season],['慢慢长出第一片叶。','有光的时候，就向光舒展。','把今天的收获带回家。','静下来，听雪落在帐顶。'][season])
        }
        ui.meter('第 '+(index+1)+' / 7 章　'+movements[index].title,ratio)
        return
      }
      const duration = short?40:song.duration
      if(!Number.isFinite(duration)) return
      const ratio = second/duration
      visualProgress=ratio
      windowProgress=ratio
      ui.meter(short?'岁音 · 选段':'岁音 · 全曲',ratio)
      if(chapter===0 && ratio>=.09) {
        visual='release'
        chapter++
        speak('放下','想一件今天可以先放下的事。')
        offer('release')
      }
      if(chapter===1 && ratio>=.21) {
        visual='wish'
        chapter++
        speak('祈福','心里念一个名字，为他留一盏灯。')
        offer('wish')
      }
      if(chapter===2 && ratio>=1/3) {
        chapter++
        ui.action()
        speak('静听','愿此刻，只闻山水。')
      }
      if(chapter===3 && ratio>=.74) {
        visual='ring'
        chapter++
        speak('合铃','我先起铃。你也愿意应一声吗？')
        offer('ring')
      }
      if(song.ended || (short && second>=duration)) nextSeason()
    } else if(phase==='season') {
      visualProgress=(season+second/(short?6:song.duration||60))/4
      ui.meter('四时　'+titles[season],(season+second/(short?6:song.duration||60))/4)
      if(song.ended || (short && second>=6)) {
        season++
        if(season===4) complete()
        else nextSeason()
      }
    }
  }
  function update(delta,director,snap,camera) {
    const {song}=music
    if(paused || (['quiet','performance','season'].includes(phase) && !song.ended && (song.paused || song.readyState<2)))delta=0
    age += delta
    clock += delta
    let mode = 'bow', pose = 'idle', progress = 0
    if(phase==='entry') {
      mode = 'entry'
      progress = clamp(age/4.6)
      pose = progress>.13 && progress<.95 ? 'walk' : 'idle'
      player.position.z = T.MathUtils.lerp(7,altar.z,ease((progress-.13)/.82))
      player.rotation.y = T.MathUtils.lerp(Math.PI,altar.take,ease((progress-.84)/.16))
      if(progress===1)meet()
    } else if(phase==='salute'){
      pose='ring'
      progress=clamp(age/1.94)
      if(progress===1)invite()
    } else if(phase==='offering') {
      progress = clamp(age/8)
      offerIncense(progress)
      if(progress>.76 && progress<1) pose = 'walk'
    } else if(phase==='bow') {
      pose = 'bow'
      progress = clamp(age/2.12)
      if(progress===1) {
        hall.chime(clock)
        bows++
        if(bows<3) ready()
        else {
          start('guide')
          progress = 0
          pose = 'idle'
          speak('灯引入席',seat.label+'，请循灯光入席。')
        }
      }
    } else if(phase==='guide') {
      mode = 'guide'
      pose = 'walk'
      progress = seating(delta)
      if(phase==='settle') {
        mode = pose = 'sit'
        progress = 0
      }
    } else if(!['respect','incense','bell'].includes(phase)) {
      mode = 'sit'
      pose = 'sit'
      progress = phase==='settle'?clamp(age/1.24):1
      if(phase==='settle'&&progress===1){
        start('intention')
        speak('息灯 · 安坐','灯可暂歇，愿可轻安。')
        ui.action('静坐 · 寄一愿',ask)
      }else if(phase==='intention'&&age>=1&&!answeredLight&&!paused){
        answeredLight=true
        ask()
      }else if(phase==='answer'&&age>=4.3){
        hall.bless(clock)
        hall.seal(true)
        ui.receiveSeal()
        start('award')
        speak('岁君赐印','以金缕系愿，以一灯伴归。')
        soundBell(659.25)
      }else if(phase==='award'&&age>=4.4){
        start('quiet')
        visual='quiet'
        speak('静心 · 七声','听一铃，放下一念。余声与你相伴。')
        music.play('release')
      }else if(!paused&&['quiet','performance','season'].includes(phase))advance()
      if(clock-ringTime<1.82) {
        mode = 'ring'
        progress = clamp((clock-ringTime)/1.82)
        pose = 'sitRing'
      }
    }
    const seated = pose==='sit' || pose==='sitRing'
    const targetLight=['intention','answer','award','quiet','performance','season'].includes(phase)?.36:1
    dim+=(targetLight-dim)*(1-Math.exp(-delta*1.38))
    hall.light(dim)
    player.userData.expression(['award','finish'].includes(phase)?'moved':seated&&phase!=='answer'?'peace':'pray')
    player.userData.pose(phase==='offering' && pose==='walk'?-clock:clock,pose,progress)
    follow(delta,progress,seated,pose==='walk')
    hall.animate(clock,phase,player.position,progress,mode==='ring',age)
    director.update(delta,{mode:showFace && seated?'portrait':mode,player:player.position,point:throne,progress,time:clock,snap})
    if(phase==='offering'&&!ticketInfo.still){
      const blend=ease(progress/.16)*ease((1-progress)/.21)
      const arc=Math.PI*2*(progress-Math.sin(progress*Math.PI*2)*.605/(Math.PI*2))
      const radius=camera.aspect<.75?3.32:2.63
      const eye=new T.Vector3(radius*Math.sin(arc),1.85+.53*Math.sin(progress*Math.PI)**2,-2.81+radius*Math.cos(arc))
      const focus=new T.Vector3(0,.89,-2.8)
      const look=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye,focus,camera.up))
      camera.position.lerp(eye,blend)
      camera.quaternion.slerp(look,blend)
      camera.updateMatrixWorld()
    }
    if(phase==='bell'&&mark&&!ticketInfo.still){
      const blend=ease(age/1.6)*ease((4.8-age)/1.6)
      const eye=mark.clone().add(new T.Vector3(-Math.sign(mark.x)*1.55,.17,3.6))
      const aim=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye,mark,camera.up))
      camera.position.lerp(eye,blend)
      camera.quaternion.slerp(aim,blend)
      camera.updateMatrixWorld()
    }
    hall.clearForeground(camera,player.position)
  }
  function film() {
    if(!['quiet','performance','season','finish'].includes(phase))return null
    return {windowProgress,personal,mood:counselByMood[mood],prayer:counselByWish[wish],narrate:ticketInfo.narrate,
      phase:visual,season:visual==='season'?season:-1,clock,progress:visualProgress,sinceRing:clock-visualBell}
  }
  function close(){
    card.hidden=true
    phase='outside'
    skip.hidden=true
  }
  return {scene,prepare,update,film,close,pause(value){paused=value;skip.disabled=value},portrait(){showFace=!showFace}}
}
