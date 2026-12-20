import { tracks,resolveTrack } from './water.js'
import { interludes,gardenTrack } from './interludes.js'
import { fade,instrument,rootFor } from './chimes.js'

const zones=['garden','market','hall','private','listen']

function source(name) {
  const encoded=document.getElementById('track-'+name)?.textContent
  if(!encoded) return (Object.hasOwn(interludes,name)?'quiet/':'water/')+name+'.mp3'
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),char=>char.charCodeAt(0))
  return URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}))
}

export function createMusic(failed=()=>{}) {
  const channels=[]
  const volumes={music:.55,nature:.12,effects:.65}
  const buses={}
  let quietUntil=0
  let context,output,analyser,samples,spectrum,bins,duck,sceneGain
  let woods,market,bells,motifs,offering
  let active,idleSong,versionChoice='A',zone='garden',root=rootFor('甲')
  let enabled=true,outdoor=true,night=false,automatic=true
  let started=false,paused=false,trackPaused=false,error=false
  let nextGarden=0,step=0,nextBeat=0,nextCall=0,nextStream=0,nextBell=0

  function gainTo(target,value=1) {
    const gain=context.createGain()
    gain.gain.value=value
    gain.connect(target)
    return gain
  }
  function initialize() {
    if(context)return
    context=new (window.AudioContext||window.webkitAudioContext)()
    output=gainTo(context.destination,Number(enabled))
    analyser=context.createAnalyser()
    analyser.fftSize=256
    samples=new Float32Array(analyser.fftSize)
    analyser.connect(output)
    for(const [key,volume] of Object.entries(volumes))buses[key]=gainTo(analyser,volume)
    duck=gainTo(buses.music)
    spectrum=context.createAnalyser()
    spectrum.fftSize=1024
    spectrum.smoothingTimeConstant=.74
    bins=new Uint8Array(spectrum.frequencyBinCount)
    spectrum.connect(duck)
    sceneGain=gainTo(spectrum,0)
    woods=instrument(context,buses.nature)
    market=instrument(context,sceneGain)
    bells=instrument(context,buses.effects)
    motifs=instrument(context,buses.effects)
    offering=instrument(context,buses.music)
    for(let index=0;index<2;index++) {
      const song=document.createElement('audio')
      song.hidden=true
      song.preload='none'
      document.body.append(song)
      const gain=gainTo(spectrum,0)
      context.createMediaElementSource(song).connect(gain)
      const channel={song,gain,name:'',until:0,fadeIn:0}
      song.onended=()=>{
        if(channel===active && automatic && zone==='garden') {
          nextGarden=context.currentTime+(night?65:32)
        }
      }
      channels.push(channel)
    }
    resetNature()
    setInterval(tick,160)
  }
  function unlock() {
    initialize()
    if(!paused && context.state!=='running')context.resume().catch(failed)
  }
  function soften(level,duration) {
    const now=context.currentTime
    if(now+duration<quietUntil)return
    quietUntil=now+duration
    fade(duck.gain,level,now,.075)
    duck.gain.setTargetAtTime(1,quietUntil,.52)
  }
  function bell(frequency=523.25,volume=.095,delay=0) {
    if(!enabled || paused || !context || volume<=0)return
    bells.bell(frequency,volume,context.currentTime+delay)
    if(volumes.effects && volume>=.06)soften(.84,delay+.44)
  }
  function setTone(stem) {
    root=rootFor(stem)
  }
  function chime() {
    if(!enabled || paused)return
    unlock()
    const now=context.currentTime
    bells.bell(root,.119,now,1.2)
    bells.bell(root*1.5,.043,now+.42,.85)
    if(volumes.effects)soften(.71,1.15)
  }
  function gong() {
    if(!enabled || paused || !volumes.effects)return
    unlock()
    bells.gong()
    soften(.62,1.85)
  }
  function incense() {
    if(!enabled || paused)return
    unlock()
    offering.incense()
    if(volumes.music)soften(.32,7.36)
  }
  function drum(volume,accent=false,delay=0) {
    if(!enabled || paused || !context || volume<=0)return
    bells.drum(volume,accent,context.currentTime+delay)
  }
  function motif(notes,transpose=1) {
    if(!enabled || paused)return
    unlock()
    motifs.motif(notes,transpose)
    if(volumes.effects)soften(.34,notes.length*.51)
  }

  function clear(channel) {
    const {song}=channel
    song.pause()
    if(song.src.startsWith('blob:'))URL.revokeObjectURL(song.src)
    song.removeAttribute('src')
    song.removeAttribute('data-track')
    song.load()
    channel.name=''
    channel.until=0
  }
  function retire(seconds) {
    const previous=active
    active=null
    if(!previous)return
    previous.song.removeAttribute('data-track')
    if(previous.song.paused || previous.song.ended || paused)return clear(previous)
    fade(previous.gain.gain,0,context.currentTime,seconds)
    previous.until=context.currentTime+seconds
  }
  function run() {
    if(!active || paused || trackPaused || active.song.ended)return
    const {song}=active
    const src=song.src
    song.play().catch(reason=>{
      if(active?.song!==song || song.src!==src || paused || trackPaused || reason.name==='AbortError')return
      error=true
      failed(reason)
    })
  }
  function trackLevel() {
    const piece=interludes[active.name]??tracks[active.name]
    return piece.level*(automatic?(night?.25:.48):1)
  }
  function playTrack(name,loop,fadeIn) {
    const previous=active
    retire(Math.max(.05,Math.min(fadeIn,1.8)))
    active=channels.find(channel=>!channel.name) || channels.find(channel=>channel!==previous)
    if(active.name)clear(active)
    error=trackPaused=false
    active.name=name
    active.fadeIn=fadeIn
    const {song,gain}=active
    song.dataset.track=name
    song.loop=loop
    song.src=source(name)
    const now=context.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(0,now)
    gain.gain.linearRampToValueAtTime(trackLevel(),now+fadeIn)
    run()
  }
  function play(key,loop=false,fadeIn=.75) {
    const name=Object.hasOwn(interludes,key)?key:resolveTrack(key,versionChoice)
    unlock()
    started=true
    automatic=false
    market.stop(.55)
    playTrack(name,loop,Number.isFinite(fadeIn)?Math.max(0,fadeIn):.75)
  }
  function retry() {
    if(!error || !active || paused || active.song.ended)return
    unlock()
    playTrack(automatic?gardenTrack():active.name,active.song.loop,active.fadeIn)
  }
  function syncGarden() {
    if(nextGarden>context.currentTime)return
    const today=gardenTrack()
    if(!nextGarden && active?.name===today)return
    nextGarden=0
    playTrack(today,false,2.4)
  }
  function spectrumFrame() {
    if(!spectrum||!enabled||paused||trackPaused)return {bass:0,treble:0,energy:0}
    spectrum.getByteFrequencyData(bins)
    function level(low,high) {
      const perBin=context.sampleRate/spectrum.fftSize
      const first=Math.floor(low/perBin),end=Math.min(bins.length,Math.ceil(high/perBin))
      let power=0
      for(let index=first;index<end;index++)power+=bins[index]**2
      return Math.min(1,Math.sqrt(power/(end-first))/210)
    }
    return {bass:level(45,260),energy:level(140,1350),treble:level(1900,5900)}
  }
  function resetNature() {
    if(!context)return
    const now=context.currentTime
    nextCall=now+1.1
    nextStream=now+.35
    nextBell=now+12+Math.random()*10
  }
  function isMarket() {
    return started && automatic && outdoor && zone==='market'
  }
  function tick() {
    const now=context.currentTime
    for(const channel of channels)if(channel.until && channel.until<=now)clear(channel)
    if(paused || !enabled || !outdoor || !started || context.state!=='running')return
    if(volumes.nature>0) {
      if(now>=nextCall) {
        woods.call(now+.03,night)
        nextCall=now+(night?4:8)+Math.random()*(night?6:10)
      }
      if(!night && now>=nextStream) {
        woods.stream(now+.03)
        nextStream=now+2.1+Math.random()*3.2
      }
      if(night && now>=nextBell) {
        woods.bell(Math.random()<.5?659.25:440,.105,now+.03)
        nextBell=now+23+Math.random()*22
      }
    }
    if(!automatic || trackPaused)return
    if(zone==='garden')syncGarden()
    if(isMarket()) {
      if(nextBeat<now)nextBeat=now+.025
      while(nextBeat<now+.38) {
        market.marketBeat(step,nextBeat)
        step=(step+1)%64
        nextBeat+=.26+(step===0?4.16:0)
      }
    }
  }
  function beginScene() {
    if(!started || !automatic || !outdoor || !enabled || paused || trackPaused || active)return
    if(zone==='garden') {
      nextGarden=0
      syncGarden()
    } else if(zone==='market' && !nextBeat) {
      const now=context.currentTime
      nextBeat=now+.08
      sceneGain.gain.cancelScheduledValues(now)
      sceneGain.gain.setValueAtTime(0,now)
      fade(sceneGain.gain,night?.53:.94,now,.65)
      tick()
    }
  }
  function stop() {
    automatic=false
    trackPaused=error=false
    nextGarden=quietUntil=0
    if(!context)return
    retire(.72)
    market.stop(.52)
    bells.stop(.22)
    motifs.stop(.22)
    offering.stop(.32)
    fade(duck.gain,1,context.currentTime,.3)
  }
  function start() {
    if(!enabled || paused)return
    unlock()
    if(started)return
    started=true
    beginScene()
  }
  function resumeScene() {
    stop()
    automatic=true
    nextBeat=step=0
    beginScene()
  }
  function setZone(value) {
    if(!zones.includes(value) || value===zone)return
    zone=value
    outdoor=value!=='hall' && value!=='private'
    woods?.stop(.45)
    resetNature()
    resumeScene()
  }
  function setOutdoor(value) {
    if(outdoor===value)return
    outdoor=value
    if(!value) {
      woods?.stop(.45)
      if(zone==='garden' || zone==='market') {
        stop()
        automatic=true
      }
    } else {
      resetNature()
      beginScene()
    }
  }
  function setNight(value) {
    if(night===value)return
    night=value
    if(!context)return
    woods.stop(.45)
    resetNature()
    if(automatic && active)fade(active.gain.gain,trackLevel(),context.currentTime,1.45)
    if(isMarket())fade(sceneGain.gain,night?.53:.94,context.currentTime,1.45)
  }
  function resumePlayback() {
    if(!active)return beginScene()
    if(paused || trackPaused)return
    if(error)return retry()
    if(automatic && zone==='garden' && !nextGarden && active.name!==gardenTrack())return syncGarden()
    run()
  }
  function pauseTrack(value) {
    trackPaused=value
    if(value) {
      active?.song.pause()
      if(isMarket())market.stop(.08)
    } else if(isMarket())nextBeat=context.currentTime+.04
    else resumePlayback()
  }
  function pause(value) {
    paused=value
    if(!context)return
    if(value) {
      for(const channel of channels)channel.song.pause()
      context.suspend().catch(failed)
    } else {
      unlock()
      resumePlayback()
    }
  }
  function toggle() {
    enabled=!enabled
    if(output)fade(output.gain,Number(enabled),context.currentTime,.04)
    if(!enabled) {
      bells?.stop()
      motifs?.stop()
    } else beginScene()
    return enabled
  }
  function setVolume(channel,value) {
    if(!Object.hasOwn(volumes,channel))return
    volumes[channel]=Math.max(0,Math.min(1,Number(value)||0))
    if(context)fade(buses[channel].gain,volumes[channel],context.currentTime,.14)
  }
  function level() {
    if(!enabled || context?.state!=='running')return 0
    analyser.getFloatTimeDomainData(samples)
    return Math.min(1,Math.sqrt(samples.reduce((sum,value)=>sum+value*value,0)/samples.length)*5)
  }
  return {
    start,play,pause,pauseTrack,bell,drum,motif,stop,unlock,toggle,setVolume,setOutdoor,setNight,spectrumFrame,
    setZone,setTone,chime,gong,incense,resumeScene,retry,
    get zone(){return zone},get market(){return isMarket()},get automatic(){return automatic},
    get version(){return versionChoice},set version(value){versionChoice=value},
    get song(){return active?.song??(idleSong??=document.createElement('audio'))},get current(){return active?.name||''},
    get enabled(){return enabled},get started(){return started},get failed(){return error},
    get outdoor(){return outdoor},get night(){return night},
    get level(){return level()},get paused(){return paused||trackPaused},
    get volumes(){return {...volumes}}
  }
}
