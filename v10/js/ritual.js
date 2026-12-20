import * as T from './three.module.js'
import { makeHall, throne, altar } from './hall.js'
import { skyStairs } from './visions.js'
import { prayers,terms } from './interludes.js'
const closingTime={finish:1.4,gong:1.42,echo:1.27,bag:2.28,crown:1.85,halo:1.85,tag:.86,takeBell:1.42,three:.64,farewell:5}
const closing=Object.keys(closingTime)

import { viewCard } from './invitation.js'
import { describe,wishes,counselByMood,counselByWish } from './destiny.js'

const stageLines = ['听见铃的起音','让肩慢慢松下来','跟着余音，轻轻呼气','此刻不赶路','想起一个牵挂的人','把祝愿留给他','最后一声，留给自己']
const tones = [392,440,523.25,587.33,659.25,523.25,392]
const titles = ['春生','夏长','秋收','冬藏']
const bowLines = ['一拜 · 敬岁','二拜 · 感念','三拜 · 祈安']
const ease = amount=>T.MathUtils.smoothstep(amount,0,1)
const clamp = amount=>T.MathUtils.clamp(amount,0,1)

export function createCeremony(ui,music,finish) {
  const stairs=skyStairs()
  const scene = new T.Scene()
  const hall = makeHall(scene)
  let age,phase,seat,player,lamb,clock,bows,chimes,act,season,tag,acts,lastTerm
  let route,travel,ringTime,showFace,paused,placed
  let visual,visualProgress,visualBell,ticketInfo,personal,mark,dim,windowProgress
  let mood=0,wish=0,answeredLight=false
  const card=document.querySelector('#card')
  card.onclick=()=>viewCard(personal)
  const skip=document.querySelector('#nextChapter')
  skip.textContent='跳过本章'
  skip.onclick=()=>{
    if(paused)return
    if(phase==='quiet')summon(0)
    else if(phase==='performance')onward()
    else if(phase==='transition')beginMusic()
  }
  function speak(title,words) {
    ui.cue(title,'提灯人「'+words+'」')
  }
  function start(next) {
    document.querySelector('#action').disabled=!!paused
    stairs(null)
    phase = next
    skip.hidden=!['performance','quiet','transition'].includes(next)
    document.body.dataset.act=String(act+1)
    if(next!=='performance')ui.endFilm()
    document.querySelector('#auto-film').hidden=next!=='performance'||act!==1
    document.querySelector('#face').hidden=closing.includes(next)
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
    hall.setTags(ticket.tags||0)
    act=0
    lastTerm=tag=''
    route = hall.prepare(seat,ticket.classic,player)
    mark=hall.attune(personal)
    hall.seal(ticket.completed)
    scene.add(player,lamb)
    player.position.set(0,.022,7)
    player.rotation.y = Math.PI
    bows = chimes = clock = season = 0
    showFace = paused = placed = false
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
      acts=[
        {title:'第一幕 · 祈愿 · '+wishes[wish],poem:counselByWish[wish],key:prayers[wish]},
        {title:'第二幕 · 太岁赐音 · 化岁',poem:personal.poem,key:'04'+ticketInfo.version},
        {title:'第三幕 · 四时平安',poem:'四时有序，二十四节气皆安。',key:'seasons'}
      ]
      start('answer')
      speak('寄愿 · '+wishes[wish],counselByMood[mood])
      hall.offer(clock,'wish',player.position)
      music.chime()
    },ticketInfo.wish)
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
  function summon(index){
    act=index
    start('change')
    music.stop()
    windowProgress=null
    const lines=['先听心里的一愿。铃落，灯静。','灯影将合，岁君携瑞羊渡水而来。','让一声铃，送春夏，也迎秋冬。']
    speak(acts[act].title,lines[act])
    ui.action('鸣铃 · 启第'+'一二三'[act]+'幕',()=>{
      if(paused||phase!=='change')return
      start('transition')
      ringTime=visualBell=clock
      music.chime()
      hall.chime(clock)
      hall.offer(clock,'ring',player.position)
      speak(acts[act].title,acts[act].poem)
    })
  }
  function beginMusic(){
    start('performance')
    visual=['wish','listen','season'][act]
    visualProgress=windowProgress=0
    season=-1
    speak(acts[act].title,acts[act].poem)
    music.play(acts[act].key,false,act===1?2.7:1.65)
  }
  function onward(){
    if(phase!=='performance')return
    if(act<2)return summon(act+1)
    complete()
  }
  function advance(){
    if(phase==='quiet'){
      visualProgress=clamp(age/30)
      if(age>=1+chimes*4&&chimes<7){
        soundBell(tones[chimes])
        speak('静心 · '+'一二三四五六七'[chimes]+'声',stageLines[chimes])
        chimes++
      }
      ui.meter('闻铃　'+chimes+' / 7　·　'+Math.min(30,Math.floor(age))+'″',visualProgress)
      if(age>=30)summon(0)
      return
    }
    const {song}=music
    if(song.ended)return onward()
    if(!Number.isFinite(song.duration)||song.paused)return
    const ratio=clamp(song.currentTime/song.duration)
    windowProgress=visualProgress=ratio
    if(act===1){
      visual=ratio<.22?'listen':ratio<.57?'release':ratio<.78?'wish':'ring'
      if(ratio>.2)ui.cue()
    }
    if(act===2){
      const next=Math.min(3,Math.floor(4*ratio))
      if(next!==season){
        season=next
        hall.setSeason(season)
      }
      const term=terms[Math.min(23,Math.floor(24*ratio))]
      if(term!==lastTerm){
        lastTerm=term
        speak(titles[season]+' · '+term,['枝上新芽，愿你有新的开始。','一池清荷，愿你得片刻清凉。','稻香入户，愿你有收获。','炉边夜话，愿有人听你说。'][season])
      }
    }
    ui.meter(acts[act].title+'　'+Math.floor(song.currentTime)+' / '+Math.round(song.duration)+' 秒',ratio)
  }
  function complete(){
    music.stop()
    windowProgress=null
    hall.bless(clock)
    music.gong()
    hall.chime(clock)
    closingStep('finish','礼成 · 岁岁安和','乐声已收，愿你带着这一盏光回去。','叩本命钟',()=>{
      music.gong()
      hall.chime(clock)
      closingStep('gong','一钟 · 闻远','听钟声越过山谷。','摇本命铃',()=>{
        music.chime()
        ringTime=clock
        closingStep('echo','一铃 · 应心','这一声，只属于你。','接过岁灯福袋',()=>{
          closingStep('bag','灯火入囊','双手承接，愿灯火伴你归去。','领丁未羊角冠',()=>{
            ui.award('crown')
            closingStep('crown','岁君赐冠','在羊角间，存一线天河的光。','为灵伴添光',()=>{
              ui.award('halo')
              hall.seal(true)
              closingStep('halo','灵伴承光','还请把这份心愿，留在岁君身旁。','选一枚愿签',pickTag)
            })
          })
        })
      })
    })
  }
  function closingStep(next,title,line,label,press){
    start(next)
    speak(title,line)
    if(label)ui.action(label,()=>{
      if(phase!==next||paused||age<closingTime[next])return
      press()
    })
  }
  function pickTag(){
    ui.chooseTag(wishes[wish],value=>{
      tag=value
      closingStep('tag','亲手系签',value,'把签挂在岁君身旁',()=>{
        hall.bless(clock)
        music.bell(659.25)
        closingStep('takeBell','签已挂好 · 殿侧领铃','请将这枚铃，系在身旁。','领取随身铃',()=>{
          ui.award('bell')
          closingStep('three','铃随身 · 三声辞岁','第一声，谢今日相逢。')
          let count=0
          const ring=()=>{
            if(paused||clock-ringTime<1.23||phase!=='three')return
            ringTime=clock
            music.chime()
            hall.chime(clock)
            count++
            if(count===3){
              speak('三声已足','请随我出殿。')
              ui.action('随提灯人出殿',()=>{
                if(paused||phase!=='three'||clock-ringTime<1.15)return
                start('farewell')
                speak('灯引归途','愿你所行的每一程，都有光亮。')
              })
            }else{
              speak('铃随身 · '+count+' / 3',count===1?'第二声，念身边的人。':'第三声，愿此心安。')
              ui.action('摇铃 · '+(count+1)+' / 3',ring)
            }
          }
          ui.action('摇铃 · 1 / 3',ring)
        })
      })
    })
  }
  function update(delta,director,snap,camera) {
    const {song}=music
    if(paused || (phase==='performance' && !song.ended && (song.paused || song.readyState<2)))delta=0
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
      progress = clamp(age/4.36)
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
    } else if(closing.includes(phase)){
      if(phase==='farewell'&&age>=5){
        finish({wish:wishes[wish],tag,acts})
        return
      }
      pose=phase==='farewell'?'walk':clock-ringTime<1.17?'ring':phase==='bag'?'salute':'idle'
      if(pose==='salute')pose='wave'
      progress=pose==='ring'?clamp((clock-ringTime)/1.17):clamp(age/2.05)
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
      }else if(phase==='answer'&&age>=2.8){
        hall.bless(clock)
        start('quiet')
        visual='quiet'
        speak('静心 · 七声','听一铃，放下一念。余声与你相伴。')
      }else if(!paused&&phase==='transition'&&age>=(act===1?4.6:2.7))beginMusic()
      else if(!paused&&['quiet','performance'].includes(phase))advance()
      if(clock-ringTime<1.82) {
        mode = 'ring'
        progress = clamp((clock-ringTime)/1.82)
        pose = 'sitRing'
      }
    }
    const seated = pose==='sit' || pose==='sitRing'
    if(phase==='transition'&&act===1&&!ticketInfo.still)stairs(clamp(age/4.6))
    const targetLight=['intention','answer','change','transition','quiet','performance'].includes(phase)?(act===1?.13:.24):1
    dim+=(targetLight-dim)*(1-Math.exp(-delta*1.38))
    hall.light(dim)
    player.userData.expression(closing.includes(phase)?'moved':seated&&phase!=='answer'?'peace':'pray')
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
    if(closing.includes(phase)){
      hall.closing(camera,phase,age,player,lamb)
      const locked=age<closingTime[phase]||(phase==='three'&&clock-ringTime<1.24)
      document.querySelector('#action').disabled=paused||locked
    }
    hall.clearForeground(camera,player.position)
  }
  function film() {
    if(phase==='transition'&&act===2){
      const ratio=clamp(age/2.7)
      return {act,interlude:true,windowProgress:ratio,progress:ratio,season:Math.min(3,Math.floor(4*ratio)),phase:'season',clock,personal,sinceRing:clock-visualBell}
    }
    if(phase!=='performance')return null
    return {act,choice:wish,autoExpand:ui.autoExpand(),windowProgress,personal,mood:counselByMood[mood],prayer:counselByWish[wish],narrate:ticketInfo.narrate,
      phase:visual,season:visual==='season'?season:-1,clock,progress:visualProgress,sinceRing:clock-visualBell}
  }
  function close(){
    card.hidden=true
    stairs(null)
    phase='outside'
    document.querySelector('#action').disabled=false
    delete document.body.dataset.act
    document.querySelector('#auto-film').hidden=true
    skip.hidden=true
  }
  return {scene,prepare,update,film,close,pause(value){paused=value;skip.disabled=value},portrait(){showFace=!showFace}}
}
