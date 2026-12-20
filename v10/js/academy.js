import * as T from './three.module.js'
import { makeGuest } from './characters.js'
import { paint } from './textile.js'
import { find,makeButton } from './interface.js'

export const lessons=[
  ['道德经','第八章 · 节选','上善若水。','水善利万物而不争，','处众人之所恶，','故几于道。'],
  ['论语','学而第一 · 节选','学而时习之，不亦说乎？','有朋自远方来，','不亦乐乎？','人不知而不愠，','不亦君子乎？'],
  ['诗经','卫风 · 木瓜 · 节选','投我以木瓜，','报之以琼琚。','匪报也，','永以为好也。']
]
export const order=[['敬先贤',4],['敬老师',4],['敬同窗',1],['老师还礼',3]]
export function classRoom(music,archive,leave){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(45,1,.1,80)
  scene.background=new T.Color(0x283e42)
  const sun=new T.DirectionalLight(0xffdbac,2.4)
  sun.position.set(-4,6,5)
  scene.add(sun,new T.HemisphereLight(0xfff3d7,0xf1a58a,1.81))
  const ink=0x173f43,wood=0x884022,gold=0xe9ac52,red=0xb33023
  function part(geometry,tint,left,up,depth){
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:tint}))
    mesh.position.set(left,up,depth)
    scene.add(mesh)
    return mesh
  }
  const box=(tint,left,up,depth,width,height,length)=>part(new T.BoxGeometry(width,height,length),tint,left,up,depth)
  box(wood,0,-.115,1,22,.23,23)
  for(let row=-5;row<11;row++)box(0x5e2a24,0,0,row*.71,18,.012,.024)
  box(ink,0,3.5,-3.38,21,9,.23)
  box(0x364d52,0,.014,1.1,3.6,.022,9.3)
  for(const side of [-1,1]){
    box(gold,1.67*side,.032,1.1,.023,.014,9.3)
    box(red,4.28*side,2.94,-2.86,.36,6,.36)
    box(gold,4.28*side,.38,-2.86,.43,.15,.43)
    for(let windowIndex=0;windowIndex<4;windowIndex++){
      const left=side*(5.38+windowIndex*1.49)
      box(0xe8c692,left,3.08,-3.16,1.41,4.33,.09)
      for(let row=0;row<7;row++)box(wood,left,1.03+row*.67,-3,1.45,.047,.11)
      for(const bar of [-.42,0,.42])box(wood,left+bar,3.08,-3,.042,4.24,.09)
    }
    for(const level of [4.91,5.18])box(level<5?gold:wood,0,level,-2.84,20,.18,.5)
    for(const along of [-1.73,1.85]){
      const left=side*4.14
      const lantern=part(new T.SphereGeometry(.373,18,14),red,left,3.19,along)
      lantern.scale.y=1.25
      lantern.material.emissive.set(0xad2616)
      box(gold,left,4.42,along,.025,1.75,.025)
      box(gold,left,2.73,along,.28,.075,.28)
      box(red,left,2.51,along,.061,.39,.061)
    }
    for(const level of [1.36,4.72])box(gold,0,level,-2.816,7.84,.099,.133)
    box(wood,3.75*side,3.04,-2.81,.16,3.45,.176)
    for(const row of [0,1]){
      const left=side*(2.54+row*.39),depth=1.56+row*1.81
      box(0x532422,left,.32,depth-.64,1.26,.098,.55)
      box(0xecd6a0,left,.391,depth-.64,.69,.052,.34)
      for(const end of [-1,1])box(wood,left+.48*end,.16,depth-.64,.08,.32,.44)
    }
  }
  const scroll=paint(1536,684,()=>{})
  const screen=new T.Mesh(new T.PlaneGeometry(7.45,3.32),new T.MeshBasicMaterial({map:scroll}))
  screen.position.set(0,3.04,-2.91)
  scene.add(screen)
  const teacher=makeGuest('羊','#94372a')
  teacher.position.set(-1.66,.034,-1.03)
  teacher.scale.setScalar(1.09)
  scene.add(teacher)
  const peers=['虎','牛','龙','马'].map((animal,index)=>{
    const child=makeGuest(animal,['#237876','#39568a','#ba722e','#ae3724'][index])
    child.scale.setScalar(.87)
    child.position.set((index%2?1:-1)*(index<2?2.54:2.93),.042,index<2?1.56:3.37)
    scene.add(child)
    return child
  })
  const controls=document.createElement('section')
  controls.id='lesson'
  controls.hidden=true
  controls.innerHTML='<small></small><strong aria-live="polite"></strong><div></div>'
  document.body.append(controls)
  const buttons=controls.querySelector('div'),title=controls.querySelector('strong')
  let player,pet,stage,elapsed,active=false,line,lesson,utterance,performing,beat,lastBeat
  const stopVoice=()=>{
    if(utterance){
      utterance.onend=utterance.onerror=null
      window.speechSynthesis?.cancel()
      utterance=null
    }
  }
  function board(heading,main,after){
    const brush=scroll.image.getContext('2d')
    const gradient=brush.createLinearGradient(0,0,0,684)
    gradient.addColorStop(0,'#fff0c9')
    gradient.addColorStop(1,'#e3c889')
    brush.fillStyle=gradient
    brush.fillRect(0,0,1536,684)
    for(let ridge=0;ridge<3;ridge++){
      brush.fillStyle=['#8eab995e','#49898166','#205b5b99'][ridge]
      brush.beginPath()
      brush.moveTo(0,684)
      for(let across=0;across<=1536;across+=3){
        brush.lineTo(across,482+ridge*54+65*Math.sin(across*.006+ridge)*Math.cos(across*.0091+ridge)+20*Math.cos(across*.029+ridge))
      }
      brush.lineTo(1536,684)
      brush.fill()
    }
    brush.strokeStyle='#936430'
    brush.lineWidth=3
    for(const margin of [19,29])brush.strokeRect(margin,margin,1536-2*margin,684-2*margin)
    brush.textAlign='center'
    brush.fillStyle='#93412a'
    brush.font='52px "Songti SC",serif'
    brush.fillText(heading,768,142)
    brush.fillStyle='#133f42'
    brush.font='bold '+Math.min(153,Math.floor(1300/main.length))+'px "Kaiti SC","Songti SC",serif'
    brush.fillText(main,768,346)
    brush.font='48px "Songti SC",serif'
    brush.fillText(after,768,451)
    brush.fillStyle='#ad3726'
    brush.fillRect(1380,78,72,74)
    brush.fillStyle='#fff2c6'
    brush.font='51px serif'
    brush.fillText('学',1416,132)
    scroll.needsUpdate=true
    title.textContent=main
    controls.querySelector('small').textContent=heading+'　·　'+after
  }
  function cue(){
    performing=false
    const [name,count]=order[stage]
    board('弦歌学堂　／　开卷礼',name,'一二三四'[count-1]+'揖')
    const next=makeButton(stage===3?'肃立 · 受老师还礼':'行礼 · '+name,()=>{
      performing=true
      elapsed=0
      lastBeat=-1
      next.disabled=true
    })
    next.className='action'
    buttons.replaceChildren(next)
  }
  function choose(){
    stopVoice()
    performing=false
    stage=4
    board('礼毕　／　择一卷','今日同读','听一遍，自己也读一遍')
    buttons.replaceChildren(...lessons.map(book=>makeButton(book[0],()=>{lesson=book;line=2;read()})))
  }
  function read(){
    stopVoice()
    stage=5
    const words=lesson[line]
    board(lesson[0]+'　·　'+lesson[1],words,(line-1)+' / '+(lesson.length-2))
    const speak=makeButton('听领读',()=>{
      if(utterance){stopVoice();speak.textContent='听领读';return}
      if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){
        speak.textContent='请看投影自读'
        return
      }
      utterance=new SpeechSynthesisUtterance(words.replace('说乎','悦乎'))
      utterance.lang='zh-CN'
      utterance.rate=.75
      utterance.onend=()=>{utterance=null;speak.textContent='再听一遍'}
      utterance.onerror=()=>{utterance=null;speak.textContent='语音不可用 · 自读'}
      speak.textContent='停止领读'
      window.speechSynthesis.speak(utterance)
    })
    const previous=makeButton('上句',()=>{line--;read()})
    previous.disabled=line===2
    const next=makeButton(line===lesson.length-1?'读毕 · 收书签':'读过了 · 下句',()=>{
      music.bell(523.25,.028)
      if(++line<lesson.length)return read()
      stopVoice()
      stage=6
      const mark='弦歌书签 · '+lesson[0]
      if(!archive.data.items.some(entry=>entry.name===mark))archive.record(mark,'ink',lesson[1])
      board('太小岁　·　书签已入档','卷收，声未尽',lesson[0])
      buttons.replaceChildren(makeButton('再选一卷',choose),makeButton('下学回园',leave))
    })
    next.className='action'
    buttons.replaceChildren(previous,speak,next,makeButton('换卷',choose))
  }
  function enter(guest,companion){
    active=true
    controls.hidden=false
    document.body.dataset.school=''
    player=guest
    pet=companion
    scene.add(player,pet)
    player.position.set(0,.045,2.13)
    player.rotation.x=0
    pet.position.set(.97,.04,2.63)
    pet.rotation.y=Math.PI
    stage=elapsed=0
    music.setZone('private')
    music.play('ink',true,2)
    cue()
  }
  function render(delta,time,renderer){
    elapsed+=delta
    if(performing){
      beat=Math.floor(elapsed/1.95)
      if(beat>=order[stage][1]){
        if(++stage===4)choose()
        else cue()
      }else if(beat!==lastBeat){
        lastBeat=beat
        music.bell([392,440,523,659][beat],.04)
        board('弦歌学堂　／　开卷礼',order[stage][0],(beat+1)+' / '+order[stage][1]+' 揖')
      }
    }
    const dipping=performing?Math.sin(Math.PI*(elapsed/1.95%1))**2:0
    function pose(actor,turn,reading=false){
      actor.userData.pose(time,reading?'read':turn?'salute':'idle',turn?dipping:.52)
      actor.userData.expression(reading?'idle':turn?'pray':'joy')
      actor.rotation.x=turn?.45*dipping:0
    }
    player.rotation.y=stage===2?1.82:stage===1||stage===3?-2.66:Math.PI
    teacher.rotation.y=.5
    pose(player,stage<3,stage>=5)
    pose(teacher,stage===3)
    for(const peer of peers){
      peer.rotation.y=stage===2?-Math.sign(peer.position.x)*1.42:Math.PI
      pose(peer,stage===2||stage<2&&performing,stage>=4)
    }
    pet.userData.pose(time,'sit',1)
    camera.aspect=innerWidth/innerHeight
    const narrow=camera.aspect<1
    camera.position.set(narrow?0:.72,stage>3?2.65:2.39,stage>3?6.93:7.65)
    camera.fov=narrow?Math.max(59,2*Math.atan(.407/camera.aspect)*180/Math.PI):stage>3?42:48
    camera.lookAt(0,narrow?1.29:1.78,0)
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  function close(){
    stopVoice()
    controls.hidden=true
    delete document.body.dataset.school
    active=performing=false
    player.rotation.x=0
  }
  function silence(){
    if(!utterance)return
    stopVoice()
    buttons.children[1].textContent='听领读'
  }
  return {get active(){return active},enter,close,render,silence}
}
