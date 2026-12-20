import { find,icon } from './interface.js'
import { tracks,alternate } from './water.js'
import { interludes } from './interludes.js'

const versionModes=new Set(['private','pond','rest','wish','daily'])

function timeLabel(seconds) {
  if(!Number.isFinite(seconds))return '--:--'
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds)%60).padStart(2,'0')
}

export function setupMixer(music,mode,hold,stage,swap) {
  const panel=find('#mixer'), badge=find('#music-status'), speaker=find('#sound')
  const meter=find('#sound-meter'), menu=find('#music-scene'), seek=find('#seek')
  const play=find('#mix-play'), restart=find('#mix-replay'), mute=find('#mix-mute')
  const versionButton=find('#mix-version'), natureButton=find('#mix-nature')
  const channels=[['music','音乐音量',100],['nature','自然声',30],['effects','铃鼓声',100]]
  let lastState='',lastLevel=0
  menu.replaceChildren(new Option('水之六境',''),...Object.entries(tracks).map(([name,track])=>
    new Option(track.nayin+' · '+track.title,name)))
  const quiet=['bamboo','dew','isle','eave','pine']
  const gardenOptions=quiet.map((key,index)=>new Option('五行 · '+'木火土金水'[index]+' · '+interludes[key].title,key))
  quiet.push('lanterns')
  gardenOptions.unshift(new Option('主题曲 · '+interludes.lanterns.title,'lanterns'))
  menu.append(...gardenOptions)
  for(const [key,label,maximum] of channels) {
    const row=document.createElement('label')
    const input=document.createElement('input'), output=document.createElement('output')
    input.type='range'
    input.id=key+'-volume'
    input.max=maximum
    input.value=Math.round(music.volumes[key]*100)
    input.setAttribute('aria-label',label)
    input.oninput=()=>{
      music.setVolume(key,input.valueAsNumber/100)
      output.value=input.value+'%'
    }
    input.oninput()
    row.append(label,input,output)
    find('#sliders').append(row)
  }
  function controls() {
    const {current,song,zone,automatic,failed,outdoor,market}=music
    const place=mode()
    const stageMode=place==='stage'
    const water=Object.hasOwn(tracks,current)
    const interlude=Object.hasOwn(interludes,current)
    const fixed=zone==='hall' || zone==='private' || (!!place && !stageMode) || (interlude && !automatic && !quiet.includes(current))
    const finished=!!current && song.ended
    const canSwap=water && !finished && !failed && zone!=='hall' && (!fixed || versionModes.has(place))
    const canReplay=(water||quiet.includes(current)&&!automatic) && !fixed && !failed
    const canSeek=canReplay && !finished
    const canNature=!place && !fixed && outdoor
    const canPlay=(!!current || market) && (!finished || canReplay)
    return {place,stageMode,water,interlude,fixed,finished,canSwap,canReplay,canSeek,canNature,canPlay}
  }
  function draw() {
    const {current,song,enabled,paused,failed,started,night,outdoor,zone,market,automatic}=music
    const {place,stageMode,water,interlude,fixed,finished,canSwap,canReplay,canSeek,canNature,canPlay}=controls()
    const nature=night?'夜虫 · 远铃':'溪鸟 · 流水'
    const waiting=finished && automatic
    const piece=interludes[current]??tracks[current]
    const title=market?'穿巷赶集 · 市集小调':piece&&!waiting?piece.title:
      outdoor?nature:zone==='hall'?'主殿 · 静候':'帐中 · 余韵'
    const state=!enabled?'muted':!started?'idle':failed?'failed':paused?'paused':market?'playing':waiting?'ambient':finished?'ended':
      !current?'ambient':song.readyState<2?'loading':'playing'
    const status={idle:'点按听音',failed:'轻点重试',muted:'已静音',paused:'已暂停',ended:'曲终',
      ambient:outdoor?'山林声景':'静候',loading:'正在载入',playing:'正在播放'}[state]
    const key=[state,current,place,night,enabled,panel.open,paused,zone,outdoor,automatic,finished,failed].join(':')
    if(key!==lastState) {
      lastState=key
      badge.dataset.state=state
      badge.dataset.track=current
      badge.dataset.environment=outdoor?(night?'night':'day'):'inside'
      badge.title=title+' · '+status+'　/　音乐与自然声'
      find('#now-playing').textContent=!enabled?'已静音':!started?'听山中曲':failed?'重试播放':
        finished&&outdoor&&!place?nature:title.split(' · ')[0]
      speaker.innerHTML=icon(enabled?'sound':'silent')
      speaker.title=enabled?(started?'静音':'静音入山'):'开启声音'
      speaker.setAttribute('aria-label',speaker.title)
      speaker.setAttribute('aria-pressed',String(!enabled))
      if(panel.open) {
        for(const option of gardenOptions)option.hidden=stageMode||zone!=='garden'
        menu.value=water||quiet.includes(current)?current:''
        menu.disabled=fixed
        find('#track-list').hidden=fixed
        versionButton.disabled=versionButton.hidden=!canSwap
        versionButton.textContent=canSwap?'换听 '+tracks[alternate(current)].version+' 版':''
        find('#track-state').textContent=status+'　/　'+(outdoor?nature:'帐内 · 山外声已收起')
        find('#track-title').textContent=title
        find('#track-progress').hidden=!current||waiting
        natureButton.disabled=natureButton.hidden=!canNature
        natureButton.textContent=!automatic&&(!current||finished)?'随景听':'只听山林'
        find('#nature-volume').disabled=!outdoor
        find('#listen-note').textContent=failed?'乐曲未能载入，请点「重试」继续听这首曲子。':
          place==='ritual'?'音乐随礼程推进。调节音量不会跳过仪式。':
          place==='preview'?'正在试听。可暂停或调节音量。':
          place==='private'&&canSwap?'切换版本后从头听，出帐再听山林。':
          fixed?'乐曲随场景播放，可暂停或调节音量。':
          stageMode?'可在这里换曲。舞台画面会随音乐重新开始。':
          market?'《穿巷赶集》只在市集奏响。可暂停小调，听听四周。':
          !automatic&&(!current||finished)?'点「随景听」恢复此处的配乐。':
          !automatic?'自选曲播放一遍，曲终留下山林声。':
          interlude?'主园每日一曲，北京时间零点换曲。曲终歇一会儿，听听'+(night?'虫鸣与远铃。':'溪鸟和流水。'):''
        play.disabled=play.hidden=!canPlay
        play.textContent=failed?'重试':finished?'再听':paused?'继续':'暂停'
        restart.disabled=restart.hidden=!canReplay || finished
        restart.textContent='从头听'
        mute.textContent=enabled?'静音':'开启声音'
        seek.disabled=!canSeek
      }
    }
    if(panel.open&&current) {
      find('#played').textContent=timeLabel(song.currentTime)
      find('#duration').textContent=timeLabel(song.duration)
      if(!seek.matches(':active'))seek.value=song.currentTime/(song.duration||1)*1000
    }
    if(started) {
      const level=music.level
      meter.dataset.level=level.toFixed(3)
      const pattern=[.5,.84,1,.75,.38]
      for(const [index,bar] of [...meter.children].entries()) {
        const strength=index%2?lastLevel:level
        bar.style.height=(3+Math.min(17,32*strength)*pattern[index])+'px'
      }
      lastLevel=level
    }
  }
  function toggle() {
    const enabled=music.toggle()
    if(enabled)music.start()
    draw()
  }
  function choose(track) {
    const {fixed,stageMode}=controls()
    if(fixed || (!Object.hasOwn(tracks,track)&&!(quiet.includes(track)&&!stageMode&&music.zone==='garden')))return
    if(!music.enabled)music.toggle()
    if(stageMode)stage(track)
    else music.play(track)
    draw()
  }
  function start() {
    if(!music.started || !music.paused)music.start()
    draw()
  }
  speaker.onclick=mute.onclick=toggle
  badge.onclick=()=>{
    start()
    panel.showModal()
    draw()
  }
  menu.onchange=()=>choose(menu.value)
  versionButton.onclick=()=>{
    const {canSwap,place}=controls()
    if(!canSwap)return
    const other=alternate(music.current)
    if(place)swap(other)
    else choose(other)
    draw()
  }
  restart.onclick=()=>{
    const {canReplay,finished}=controls()
    if(canReplay && !finished)choose(music.current)
  }
  natureButton.onclick=()=>{
    if(!controls().canNature)return
    if(!music.automatic && (!music.current || music.song.ended)) {
      if(!music.enabled)music.toggle()
      music.start()
      music.resumeScene()
    } else music.stop()
    draw()
  }
  play.onclick=()=>{
    const {place,finished,canPlay}=controls()
    if(!canPlay)return
    if(music.failed) {
      if(!music.enabled)music.toggle()
      if(place && music.paused)hold(false)
      if(music.failed)music.retry()
    } else if(finished)choose(music.current)
    else if(place)hold(!music.paused)
    else music.pauseTrack(!music.paused)
    draw()
  }
  seek.oninput=()=>{
    if(controls().canSeek && !seek.disabled && Number.isFinite(music.song?.duration))
      music.song.currentTime=music.song.duration*seek.valueAsNumber/1000
  }
  find('#mix-close').onclick=find('#mix-done').onclick=()=>panel.close()
  document.addEventListener('click',event=>{
    if(!music.started && !event.target.closest('#sound,#music-status,#mixer'))start()
  },true)
  document.addEventListener('keydown',event=>{
    if(!event.repeat && !event.altKey && !event.metaKey && !event.ctrlKey &&
      /^(w|a|s|d|arrowup|arrowdown|arrowleft|arrowright|e)$/i.test(event.key) && !music.started)start()
  })
  draw()
  setInterval(draw,150)
}
