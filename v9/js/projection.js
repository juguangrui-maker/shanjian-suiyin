import * as T from './three.module.js'
import { createLandscape } from './landscape.js'
import { frameFor } from './story.js'
import { blessingLine,lightScript,narrator } from './light-script.js'
import { find } from './interface.js'

export function createProjection(music) {
  const canvas=find('#film'),button=find('#film-toggle')
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.generateMipmaps=false
  texture.minFilter=T.LinearFilter
  const picture=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:texture,toneMapped:false,transparent:true,depthWrite:false
  }))
  const frame=new T.Group()
  frame.add(picture)
  for(const side of [-1,1]){
    const brass=new T.MeshBasicMaterial({color:0xe5bb79})
    const border=new T.Mesh(new T.BoxGeometry(1.024,.014,.015),brass)
    const end=new T.Mesh(new T.BoxGeometry(.008,1.024,.014),brass)
    border.position.set(0,.505*side,-.009)
    end.position.set(.504*side,0,-.009)
    frame.add(border,end)
  }
  let draw,profile,privateRoom,scroll,openedAt,previous=-1,expanded=false
  let fullByUs=false
  let automatic=false,crossed=false,dismissed=false,pip=false
  const words=find('#benediction'),voice=narrator(music)
  function expand(value,auto=false) {
    if(!value&&expanded)dismissed=true
    automatic=auto&&value
    pip=false
    document.body.removeAttribute('data-pip')
    document.body.toggleAttribute('data-immersed',automatic)
    expanded=value
    document.body.toggleAttribute('data-film',value)
    canvas.hidden=!value
    button.textContent=value?'回到席间':'展开画卷'
    if(value && !auto && !document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().then(()=>{fullByUs=true}).catch(()=>{})
    } else if(!value && fullByUs && document.fullscreenElement) {
      document.exitFullscreen().catch(()=>{})
    }
    if(!value)fullByUs=false
  }
  document.addEventListener('fullscreenchange',()=>{
    if(fullByUs&&!document.fullscreenElement)expand(false)
  })
  button.onclick=()=>expand(!expanded)
  canvas.onclick=()=>{
    if(pip)expand(true)
    else expand(false)
  }
  function trackRitual(signals){
    const progress=signals.windowProgress
    if(progress!=null&&progress<1/3&&!dismissed&&!expanded){
      pip=true
      canvas.hidden=false
      document.body.setAttribute('data-pip','')
    }else if(pip){
      document.body.removeAttribute('data-pip')
      pip=false
      canvas.hidden=!expanded
    }
    if(progress!=null&&progress>=1/3&&progress<.72&&!crossed){
      crossed=true
      if(!dismissed&&!expanded)expand(true,true)
    }
    if(automatic&&(progress==null||progress>=.72))expand(false)
    const line=(pip||expanded)?blessingLine(signals):''
    if(words.querySelector('span').textContent!==line){
      words.querySelector('span').textContent=line
      words.querySelector('small').textContent=automatic?'岁君寄语　·　轻触回席':'丁未　·　岁灯'
      words.hidden=!line
      if(line)words.animate([{opacity:0},{opacity:1}],{duration:800,easing:'ease-out'})
    }
    voice.update(line,signals.narrate)
  }
  addEventListener('keydown',event=>{
    if(expanded&&event.key==='Escape'&&!document.querySelector('dialog[open]'))expand(false)
  })
  function close() {
    if(expanded)expand(false)
    automatic=crossed=dismissed=pip=false
    document.body.removeAttribute('data-pip')
    document.body.removeAttribute('data-immersed')
    voice.update('',false)
    words.querySelector('span').textContent=''
    words.hidden=canvas.hidden=true
    frame.removeFromParent()
    if(scroll)scroll.visible=true
    scroll=null
    openedAt=null
    delete canvas.dataset.profile
    delete canvas.dataset.phase
    button.hidden=true
    draw=profile=null
    previous=-1
  }
  function show(scene,guest,privateView) {
    if(profile===guest&&privateRoom===privateView)return
    close()
    profile=guest
    privateRoom=privateView
    draw=createLandscape(canvas,profile)
    scene.add(frame)
    button.hidden=false
    canvas.setAttribute('aria-label',profile.name+' · '+profile.nayin+'听音画卷，点击回席')
    if(!privateRoom){
      frame.position.set(0,4.67,-11.40)
      frame.scale.set(17.50,8.77,1)
    } else {
      scroll=scene.getObjectByName('本命画轴')
    }
  }
  function update(camera,clock,signals) {
    if(!draw)return
    if(!privateRoom)trackRitual(signals)
    frame.visible=!pip
    openedAt??=clock
    const reveal=T.MathUtils.smoothstep(clock-openedAt,0,1.1)
    picture.material.opacity=reveal*(privateRoom?1:.91)
    if(scroll)scroll.visible=reveal<1
    if(privateRoom) {
      const narrow=1-T.MathUtils.smoothstep(camera.aspect,.5,1.16)
      const width=4.20-.79*narrow
      frame.position.set(.12,1.964+.92*narrow,-2.146)
      frame.scale.set(width,width*9/16,1)
    }
    if(previous>=0 && clock>=previous && clock-previous<1/(expanded?24:16))return
    previous=clock
    const {song}=music
    const shot=frameFor(song.currentTime,song.duration,music.spectrumFrame(),signals)
    draw(shot)
    if(!privateRoom)lightScript(canvas,shot,signals)
    if(!expanded)texture.needsUpdate=true
    canvas.dataset.phase=shot.phase
    canvas.dataset.profile=profile.name
  }
  return {show,close,update,interrupt:voice.stop,get expanded(){return expanded}}
}
