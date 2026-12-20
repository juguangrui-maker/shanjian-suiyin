import * as THREE from './three.module.js'
import { createLandscape } from './landscape.js'
import { memory } from './visions.js'
import { frameFor } from './story.js'
import { blessingLine,lightScript,narrator } from './light-script.js'
import { find } from './interface.js'

export function createProjection(music) {
  const canvas=find('#film'),button=find('#film-toggle')
  const backdrop=find('#film-glow').getContext('2d')
  const texture=new THREE.CanvasTexture(canvas)
  texture.colorSpace=THREE.SRGBColorSpace
  texture.generateMipmaps=false
  texture.minFilter=THREE.LinearFilter
  const picture=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
    map:texture,toneMapped:false,transparent:true,depthWrite:false
  }))
  const frame=new THREE.Group()
  frame.add(picture)
  for(const side of [-1,1]){
    const brass=new THREE.MeshBasicMaterial({color:0xe5bb79})
    const border=new THREE.Mesh(new THREE.BoxGeometry(1.024,.014,.015),brass)
    const end=new THREE.Mesh(new THREE.BoxGeometry(.008,1.024,.014),brass)
    border.position.set(0,.505*side,-.009)
    end.position.set(.504*side,0,-.009)
    frame.add(border,end)
  }
  let draw,profile,privateRoom,scroll,openedAt,previous=-1,expanded=false
  let fullByUs=false,pending=false,crossed=false,manual=false
  let session=0
  const words=find('#benediction'),voice=narrator(music)
  const verse=words.querySelector('span'),caption=words.querySelector('small')
  function leaveNative(){
    if(fullByUs&&document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{})
    fullByUs=false
  }
  async function enterNative(){
    const current=session
    pending=true
    try{
      await document.documentElement.requestFullscreen()
      fullByUs=document.fullscreenElement===document.documentElement
      if(!expanded||session!==current)leaveNative()
    }catch{
      fullByUs=false
    }finally{
      pending=false
    }
  }
  function expand(value,byHand=true) {
    if(!draw)return
    if(byHand)manual=true
    expanded=value
    previous=-1
    document.body.toggleAttribute('data-pip',!privateRoom&&!value)
    document.body.toggleAttribute('data-film',value)
    canvas.hidden=privateRoom&&!value
    button.textContent=value?(privateRoom?'回到席间':'退出全屏'):'展开画卷'
    button.setAttribute('aria-expanded',String(value))
    canvas.setAttribute('aria-label',profile.name+' · '+profile.nayin+'画卷，点击'+(value?'回席':'展开'))
    if(!value)leaveNative()
    else if(byHand&&!pending&&!document.fullscreenElement&&document.documentElement.requestFullscreen){
      enterNative()
    }
  }
  document.addEventListener('fullscreenchange',()=>{
    if(fullByUs&&!document.fullscreenElement)expand(false)
  })
  button.onclick=canvas.onclick=()=>expand(!expanded)
  function trackRitual(signals){
    if(signals.act===1&&signals.windowProgress>=1/3&&!crossed){
      crossed=true
      if(signals.autoExpand!==false&&!manual)expand(true,false)
    }
    const line=signals.interlude?'一声入水，四季相迎。':blessingLine(signals)
    if(verse.textContent!==line){
      verse.textContent=line
      caption.textContent=['丁未　·　祈愿','丁未　·　赐福','丁未　·　四季平安'][signals.act]
      words.hidden=!line
      if(line)words.animate?.([{opacity:0},{opacity:1}],{duration:740,easing:'ease-out'})
    }
    voice.update(line,signals.narrate&&!signals.interlude)
  }
  addEventListener('keydown',event=>{
    if(expanded&&event.key==='Escape'&&!document.querySelector('dialog[open]'))expand(false)
  })
  function close() {
    session++
    leaveNative()
    expanded=crossed=manual=false
    document.body.removeAttribute('data-pip')
    document.body.removeAttribute('data-film')
    voice.update('',false)
    verse.textContent=''
    words.hidden=canvas.hidden=true
    frame.removeFromParent()
    if(scroll)scroll.visible=true
    scroll=null
    openedAt=null
    delete canvas.dataset.profile
    delete canvas.dataset.phase
    delete canvas.dataset.act
    button.hidden=true
    button.setAttribute('aria-expanded','false')
    draw=profile=null
    previous=-1
  }
  function show(scene,guest,privateView) {
    if(profile===guest&&privateRoom===privateView)return
    close()
    profile=guest
    privateRoom=privateView
    draw=createLandscape(canvas,profile,{hall:!privateRoom})
    if(privateRoom)scene.add(frame)
    button.hidden=false
    expand(false,false)
    if(privateRoom)scroll=scene.getObjectByName('本命画轴')
  }
  function update(camera,clock,signals) {
    if(!draw)return
    openedAt??=clock
    if(privateRoom) {
      const reveal=THREE.MathUtils.smoothstep(clock-openedAt,0,1.1)
      picture.material.opacity=reveal
      if(scroll)scroll.visible=reveal<1
      const narrow=1-THREE.MathUtils.smoothstep(camera.aspect,.5,1.16)
      const width=4.20-.79*narrow
      frame.position.set(.12,1.964+.92*narrow,-2.146)
      frame.scale.set(width,width*9/16,1)
    }else{
      trackRitual(signals)
      if(canvas.dataset.act!==String(signals.act))canvas.dataset.act=String(signals.act)
    }
    if(previous>=0 && clock>=previous && clock-previous<1/(expanded||!privateRoom?24:16))return
    previous=clock
    const {song}=music
    const shot=frameFor(song.currentTime,song.duration,music.spectrumFrame(),signals)
    if(!privateRoom){
      shot.progress=signals.windowProgress
      shot.time=signals.clock??clock
      shot.elapsed=signals.interlude?clock-openedAt:song.currentTime
      shot.expanded=expanded
    }
    draw(shot)
    if(!privateRoom){lightScript(canvas,shot,signals);memory(canvas,shot,signals)}
    else if(!expanded)texture.needsUpdate=true
    if(expanded&&camera.aspect<1)backdrop.drawImage(canvas,0,0,192,108)
    canvas.dataset.phase=shot.phase
    canvas.dataset.profile=profile.name
  }
  return {show,close,update,interrupt:voice.stop,get expanded(){return expanded}}
}
