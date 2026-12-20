import * as T from './three.module.js'
import { fairway,mainTent,mainRadius,arrival,pond,pavilionSite,crossings,drum } from './layout.js'
import { JIAZI } from './jiazi-data.js'
import { fairs,shops,specials,catalogue,fairFor } from './fair.js'
import { makeChamber } from './chamber.js'
import { portrait } from './paintings.js'
import { makeConcert } from './concert.js'
import { makeAtlas } from './atlas.js'
import { waters } from './waters.js'
import { makeGarden } from './garden.js'
import { invitation,intention,viewCard } from './invitation.js'
import { bellName,relationship,describe } from './destiny.js'
import { makeGuest,makeLamb,dressFor } from './characters.js'
import { makeDirector } from './director.js'
import { makeTravel } from './travel.js'
import { makeBell,seats } from './hall.js'
import { washTexture } from './textile.js'
import { createCeremony } from './ritual.js'
import { createMusic } from './soundscape.js'
import { tracks,forGuest,resolveTrack } from './water.js'
import { setupMixer } from './mixer.js'
import { createProjection } from './projection.js'
import { calculatePersonalSound } from './personal-sound.js'
import { find,panel,content,open,primary,list,select,toast,icon,action,cue,meter,dissolve,makeButton } from './interface.js'

const canvas = find('#world')
const renderer = new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false
const camera = new T.PerspectiveCamera(55,1,.065,180)
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(1750000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect = innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
resize()
addEventListener('resize',resize)
const colors = {金:'#456b8b',木:'#40826c',水:'#605a91',火:'#b4492c',土:'#af7747'}
const identities = JIAZI.map((item,index)=>({...item,animal:'鼠牛虎兔龙蛇马羊猴鸡狗猪'[index%12],color:colors[item.element]}))
const wishes = ['愿所得与付出相称','愿家人平安相伴','愿眼前的路慢慢清楚','愿用心之事有所成','愿日常有好眠','愿相逢时彼此真诚']
const counsel = ['留点时间给自己。','转弯处，先看清脚下。','远行不必独自赶路。','遇见好事，也记得分享。','尽兴之余记得休息。','慢一点，听完对方的话。','不必每次都争先。','也给自己留一盏灯。','专心做好眼前一件事。','愿你敢说，也愿你肯听。','守住自己的节奏。','给生活留一点空白。']
const state = {identity:identities[39],seat:seats[5],classic:false,length:0,session:1,night:false,
  written:'',completed:false,collection:new Set()}
Object.assign(state,{day:identities[0],gender:'女',pet:'母',version:'A',still:matchMedia('(prefers-reduced-motion: reduce)').matches})
state.attuned={...relationship(state.identity.animal),number:0,day:state.day.name,tone:bellName(state.day)}
const sealKey='tingyu:v9:dingwei'
try{state.completed=localStorage.getItem(sealKey)==='1'}catch{}
if(state.completed)state.collection.add('丁未 · 岁音符')
const music = createMusic(()=>{
  if(inside || listening) hold(true)
  toast('乐音未能播放，请点右上角曲名重试')
})
const wash = washTexture()
const projection = createProjection(music)
const collected = new Set()
try {
  const saved = JSON.parse(localStorage.getItem('tingyu:v8:goods')||'[]')
  for(const product of catalogue)if(saved.includes(product.item))collected.add(product.item)
} catch {}
if(find('#painting-44')){
  const classic = new Image()
  classic.id='portraitImage'
  classic.hidden=true
  classic.src=portrait(identities[43])
  document.body.append(classic)
}
function groundShadow(width) {
  const mesh = new T.Mesh(new T.PlaneGeometry(width,width*.77),new T.MeshBasicMaterial({
    color:0x24160c,map:wash,transparent:true,opacity:.58,depthWrite:false}))
  mesh.rotation.x = -Math.PI/2
  mesh.position.y = .016
  return mesh
}
function makeWorld(residents,fair) {
  const scene = new T.Scene()
  const area = makeGarden(scene,residents,fair)
  if(!residents && fair==null){
    area.waters=waters(scene)
    area.concert=makeConcert(scene)
  }
  const sky = new T.HemisphereLight(0xfff8e3,0xb0a994,1.58)
  const sun = new T.DirectionalLight(0xffe7c2,2.04)
  sun.position.set(-25,38,17)
  sun.castShadow = true
  const reach=area.wide?64:36
  if(area.wide)sun.position.multiplyScalar(1.7)
  Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:.5,far:reach*3})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .033
  scene.add(sky,sun)
  const director = makeDirector(camera,scene,area.blocks)
  const spot = id=>area.spots.find(item=>item.id===id)
  const horizon = new T.Mesh(new T.SphereGeometry(124,32,24),new T.ShaderMaterial({
    uniforms:{night:{value:0}},side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 skyRay;
    void main(){
      skyRay = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
    }`,
    fragmentShader:`varying vec3 skyRay;
    uniform float night;
    void main(){
      vec3 ray = normalize(skyRay);
      float slope = smoothstep(-.08,.75,ray.y);
      float radiance = pow(max(dot(ray,normalize(vec3(-.39,.25,-.84))),0.),16.);
      vec3 day = mix(vec3(.97,.83,.61),vec3(.21,.56,.69),slope) + vec3(.44,.22,.07)*radiance;
      vec3 evening = mix(vec3(.13,.22,.31),vec3(.012,.035,.09),slope) + radiance*.08;
      gl_FragColor = vec4(mix(day,evening,night),1.);
      #include <colorspace_fragment>
    }`
  }))
  horizon.renderOrder = -1
  scene.add(horizon)
  const target = new T.Mesh(new T.RingGeometry(.26,.31,40),new T.MeshBasicMaterial({color:0xffe79b,side:T.DoubleSide}))
  target.rotation.x = -Math.PI/2
  target.visible = false
  scene.add(target)
  return {...area,scene,sky,sun,horizon,director,spot,target,residents,fair}
}
const garden = makeWorld()
let world = garden
let player,ceremony,court,inside=false,paused=false,snap=true,listening=null,gesture=null,elapsed=0
let outside = new T.Vector3(), savedGarden = new T.Vector3()
let lastLabel, chamber, street, customer, currentFair=fairFor(new Date())
let lastStrike=-100
const atlas = makeAtlas(renderer,canvas,garden,(area,spot)=>{
  if(world!==area)home()
  walkTo(spot)
},home,showProfiles)
let lamb
const travel = makeTravel(canvas,camera,()=>!inside&&!listening&&!document.querySelector('dialog[open]')&&!atlas.active()&&!customer,
  ()=>{ if(!atlas.active() && !customer && !find('#action').hidden && !paused) find('#action').click() },()=>music.start())
function wear(profile) {
  const position = player?.position.clone()??new T.Vector3(0,.042,arrival)
  const heading = player?.rotation.y??Math.PI
  if(player) {
    player.removeFromParent()
    player.traverse(object=>{
      if(!object.isMesh) return
      object.geometry.dispose()
      if(object.skeleton) object.skeleton.dispose()
      else object.material.dispose()
    })
  }
  state.identity = profile
  const costume=dressFor(state.day)
  music.setTone(state.day.name[0])
  player = makeGuest(profile.animal,costume.color,{day:state.day,gender:state.gender})
  if(lamb){
    lamb.removeFromParent()
    lamb.traverse(object=>{
      object.geometry?.dispose()
      object.skeleton?.dispose()
      if(!object.skeleton)object.material?.dispose()
    })
  }
  lamb=makeLamb(state.pet,profile.animal)
  lamb.position.copy(position)
  lamb.position.x+=1.02
  lamb.add(groundShadow(1.24))
  world.scene.add(lamb)
  adorn(state.completed)
  player.add(groundShadow(1.66))
  makeBell(player)
  player.position.copy(position)
  player.rotation.y = heading
  world.scene.add(player)
  travel.setSpace(world,world.director,player)
}
function adorn(value) {
  player.userData.seal(value)
  lamb.userData.seal(value)
}
function receiveSeal() {
  state.completed=true
  state.collection.add('丁未 · 岁音符')
  adorn(true)
  try{localStorage.setItem(sealKey,'1')}catch{toast('本次佩印，浏览器未能保存')}
}
let nextSunset=480
function light() {
  atlas.invalidate()
  const night = state.night
  music.setNight(night)
  world.scene.background = new T.Color(night?0x344b60:0xc2d9d5)
  world.scene.fog = new T.FogExp2(world.scene.background,night?.021:world.wide?.011:.014)
  world.horizon.material.uniforms.night.value = Number(night)
  world.sky.intensity = night?1.05:1.84
  world.sky.color.set(night?0xa5bee7:0xfff8e3)
  world.sun.intensity = night?.8:2.37
  world.sun.color.set(night?0xffdaaa:0xffe7c2)
  renderer.shadowMap.needsUpdate = true
  find('#light').innerHTML = icon(night?'day':'light')
}
function arrive(space,position) {
  world = space
  music.setZone(space===street?'market':'garden')
  gesture=null
  player.rotation.x=0
  find('#season').hidden=world.fair==null
  document.body.toggleAttribute('data-fair',world.fair!=null)
  player.position.copy(position)
  player.rotation.y = Math.PI
  lamb.position.copy(position)
  lamb.position.x += 1.08
  world.scene.add(player,lamb)
  travel.setSpace(world,world.director,player)
  world.director.reset()
  world.target.visible = false
  snap = true
  lastLabel = ''
  light()
}
wear(state.identity)
arrive(garden,player.position)
const sessions = ['朝场 · 08:30','暮场 · 19:30','夜场 · 21:00']
function hold(value) {
  paused = value
  document.body.toggleAttribute('data-held',value)
  if(value)projection.interrupt()
  ceremony?.pause(value)
  music.pause(value)
  find('#pause').textContent = value?'继续':'暂停'
  find('#action').disabled = value
}
function swapTake(track) {
  if(listening?.mode==='stage')return playStage(track)
  if(!listening||listening.complete)return
  listening.track=track
  if(listening.mode==='daily')listening.title='每日一音 · '+tracks[track].title
  listening.ringTime=-10
  if(paused)hold(false)
  music.play(track)
  cue(listening.title,tracks[track].title)
}
setupMixer(music,()=>inside?'ritual':listening?.mode||'',hold,playStage,swapTake)
function updateControls() {
  find('#exit').hidden = !inside&&!listening
  find('#exit').textContent = inside?'离席':({private:'出帐',stage:'离场',pond:'离池',wish:'回游'})[listening?.mode]||'起身'
  find('#pause').hidden=(!inside&&!listening)||!!listening?.prelude
  find('#nextChapter').hidden=true
  delete document.body.dataset.wide
  find('#face').hidden = !inside
  if(inside) document.body.dataset.inside = ''
  else {
    delete document.body.dataset.inside
    delete document.body.dataset.phase
  }
  if(listening) document.body.dataset.listen = ''
  else delete document.body.dataset.listen
  action()
  cue()
  meter()
  toast('')
  lastLabel = ''
}
function leave(complete=false) {
  ceremony?.close()
  projection.close()
  if(panel.open)panel.close()
  delete document.body.dataset.pauseSite
  const wasInside = inside
  if(listening) {
    const {returnTo,mode}=listening
    if(mode==='private') {
      const heading=listening.heading
      arrive(world,returnTo)
      player.rotation.y=heading+Math.PI
      world.director.face(heading)
    } else {
      player.position.copy(returnTo)
      player.rotation.y = Math.PI
      lamb.position.copy(player.position)
      lamb.position.x += 1
      world.director.reset()
      snap = true
    }
    if(mode==='stage' && document.fullscreenElement)document.exitFullscreen().catch(()=>{})
    dissolve()
  }
  listening = null
  inside = false
  music.setZone(world===street?'market':'garden')
  hold(false)
  updateControls()
  if(wasInside) {
    arrive(garden,outside)
    dissolve()
  }
  if(complete) {
    state.collection.add('岁灯福袋 · 愿所念之人有灯可归')
    toast('福袋与岁音符已收好 · 身姿中可听四柱纳音')
  }
}
find('#exit').onclick = ()=>leave()
find('#pause').onclick = ()=>hold(!paused)
find('#light').onclick = ()=>{
  state.night = !state.night
  nextSunset=elapsed+480
  dissolve()
  light()
}
find('#reset').onclick = ()=>{
  gesture = null
  world.director.reset()
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) {
    travel.reset()
    if(inside || (listening && !listening.prelude)) hold(true)
    else music.pause(true)
  } else if(!paused) music.pause(false)
})
function showTicket(tryOn=false) {
  travel.reset()
  invitation(state,identities,seats,sessions,profile=>{
    wear(profile)
    if(tryOn) {
      music.chime()
      gesture={kind:'portrait',start:elapsed,bearing:world.director.yaw}
      toast(dressFor(state.day).colorName+' · '+state.attuned.tone+'音')
      return
    }
    music.version=state.version
    music.setZone('hall')
    music.unlock()
    outside.copy(player.position)
    ceremony??=createCeremony({action,cue,meter,intention,receiveSeal},music,()=>leave(true))
    inside=true
    gesture=null
    updateControls()
    hold(false)
    find('#location').textContent=sessions[state.session]+' · '+state.seat.label
    find('#face').textContent='近景'
    ceremony.prepare(player,lamb,{...state,notice:state.attuned.words})
    snap=true
    dissolve()
  },tryOn)
}
function walkTo(spot) {
  panel.close()
  gesture = null
  if(!travel.go(spot)) toast('这里过不去，换条路试试。')
}
function home(gate=false) {
  if(world===street)music.stop()
  panel.close()
  dismiss()
  arrive(garden,gate===true||world===garden?new T.Vector3(0,.042,arrival):savedGarden)
  dissolve()
}
function showMap() {
  if(inside||listening) return
  dismiss()
  travel.reset()
  atlas.show(world,player.position,savedGarden)
}
find('#mini').onclick=find('#map').onclick=showMap
function discard(area) {
  if(!area)return
  area.scene.traverse(object=>{
    if(object.isInstancedMesh)object.dispose()
    if(object.skeleton){
      object.skeleton.dispose()
      object.geometry.dispose()
      return
    }
    if(!object.isMesh && !object.isSprite)return
    if(!object.isSprite)object.geometry.dispose()
    object.material.map?.dispose()
    object.material.dispose()
  })
  area.sun.shadow.dispose()
}
function goCourt(profile) {
  panel.close()
  if(profile.name==='丁未')return personal(profile)
  if(world===garden) savedGarden.copy(player.position)
  if(court?.residents[0].element!==profile.element) {
    if(world===court) arrive(garden,savedGarden)
    discard(court)
    court = makeWorld(identities.filter(person=>person.name!=='丁未'&&person.element===profile.element))
  }
  if(world!==court) {
    arrive(court,new T.Vector3(0,.042,0))
    dissolve()
  }
  walkTo(court.spot(profile.name))
}
function showProfiles() {
  travel.reset()
  open('六十甲子','五音分谷 · 自在独听','<p>五座音谷，五十九顶小帐。值年丁未另留一处别席。</p>')
  const menu = select('寻帐','cycle',identities.map(item=>item.name+' · '+item.nayin+' · '+item.animal),state.identity.number-1)
  primary('入帐独听',()=>personal(identities[menu.selectedIndex]))
  primary('走进音谷 · 循声寻帐',()=>goCourt(identities[menu.selectedIndex]))
  if(state.completed)primary('四柱纳音 · 听音地图',personalMap)
}
function listen(track,title,words,mode='rest') {
  panel.close()
  travel.reset()
  music.setZone(mode==='private'?'private':'listen')
  gesture = null
  const returnTo = listening?.returnTo ?? player.position.clone()
  const since = elapsed
  const previous=listening
  listening = {track,title,words,mode,since,complete:false,ringTime:-10,returnTo,
    heading:previous?.heading,profile:previous?.profile,theme:previous?.theme,wide:false}
  updateControls()
  hold(false)
  cue(title,words)
  music.play(track)
  music.bell(523.25,.063)
  if(mode==='daily') {
    player.rotation.y = .04
    world.director.face(-.34)
  } else if(mode==='stage') {
    player.position.copy(garden.concert.seat)
    player.rotation.y=Math.PI
    lamb.position.copy(player.position)
    lamb.position.x-=.74
    stageButton()
  } else if(mode==='pond') {
    player.position.set(pond.x,.056,pond.z)
    player.rotation.y=Math.PI
    garden.waters.release(elapsed)
  }
  listening.ring = ()=>{
    if(elapsed-listening.ringTime<1.42) return
    listening.ringTime = elapsed
    music.chime()
  }
}
function daily() {
  const dailyTracks = Object.keys(tracks).sort((first,second)=>first[2].localeCompare(second[2])||first.localeCompare(second))
  const date = new Date(Date.now()+8*3600000)
  const dailyTrack = dailyTracks[Math.floor(date.getTime()/86400000)%dailyTracks.length]
  listen(dailyTrack,'每日一音 · '+tracks[dailyTrack].title,'水榭　/　'+(date.getUTCMonth()+1)+'月'+date.getUTCDate()+'日','daily')
}
function personal(profile,theme=null) {
  panel.close()
  travel.reset()
  gesture=null
  chamber??=makeChamber()
  listening={mode:'private',prelude:true,returnTo:player.position.clone(),heading:world.director.yaw,
    profile,theme,since:elapsed,ringTime:-10}
  music.setZone('private')
  hold(false)
  updateControls()
  chamber.enter(profile,player,lamb,portrait(profile))
  find('#location').textContent=profile.name+' · 本命私帐'
  cue(profile.name+' · '+profile.nayin,theme?theme.meaning:'这一席，只为你留。')
  action('向本命太岁作揖',()=>{
    music.unlock()
    listening.greet=elapsed
    music.chime()
    cue('定音',theme?theme.pillar+' · '+theme.tone+'音':'听一声，再选今天的心绪。')
    action()
  })
  dissolve()
}
function chooseSong(){
  const profile=listening.profile
  const theme=listening.theme
  const match=forGuest(profile)
  const title=theme?theme.pillar+' · '+theme.theme:profile.name+' · '+profile.nayin
  open('《'+match.title+'》',title,'<p>'+(match.matched?'本帐纳音曲':('借听 · '+match.nayin))+'　/　'+tracks[match.key+'A'].verse+'</p>')
  list(['A','B'].map(version=>['听 '+version+' 版',()=>{
    listen(match.key+version,title,theme?.reading||counsel[(profile.number-1)%12],'private')
    music.bell([293.66,329.63,392,440,523.25]['金木水火土'.indexOf(profile.element)])
  }]))
  content.insertAdjacentHTML('beforeend','<p>'+(match.matched?'同一首曲的两次演绎。':'本帐专曲未入库，画面仍按本帐纳音展开。')+'听到一半也可以点曲名换版。</p>')
}
let personalChart
function personalMap() {
  travel.reset()
  if(!state.completed)return
  if(personalChart) {
    open('四柱纳音','祈年 · 外境 · 本命 · 内境','<p>任选一柱，入帐听一段主题曲。下方是传统纳音的音乐意象，并非运势判断或专属录音。</p>')
    list(personalChart.map(theme=>[
      theme.pillar+' · '+theme.theme,
      ()=>personal(identities.find(item=>item.name===theme.ganzhi),theme),
      theme.ganzhi+' · '+theme.nayin+' · '+theme.tone+'音'
    ]))
    primary('清除本次听音资料',()=>{
      personalChart=null
      panel.close()
      toast('已清除四柱听音资料')
    })
    return
  }
  open('四柱纳音','礼成 · 自愿填写','<label>公历生日<input id="birth-date" type="date" min="1900-01-01" required></label><label>当地时间<input id="birth-time" type="time" required></label><p>使用出生地当地时间，未校正真太阳时。只在此页计算，不上传、不写入存档。时间不确定也可以直接去听本命曲。</p><p role="alert" id="chart-error"></p>')
  const date=find('#birth-date'),time=find('#birth-time')
  const now=new Date()
  date.max=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  panel.addEventListener('close',()=>{date.value='';time.value=''},{once:true})
  primary('打开听音地图',()=>{
    if(!date.reportValidity()||!time.reportValidity())return
    try {
      personalChart=calculatePersonalSound(window.Solar,date.value,time.value)
    } catch {
      find('#chart-error').textContent='没有读出对应的纳音，请核对日期与时间。'
      return
    }
    date.value=time.value=''
    personalMap()
  })
  primary('暂不填写 · 自选本命帐',showProfiles)
}
function playStage(track) {
  const name=resolveTrack(track,music.version)
  listen(name,'四时乐会 · '+tracks[name].title,'山水入画 · 点右上曲名可换曲','stage')
}
function stageButton() {
  action(listening.wide?'返回观众席':'大屏全景',()=>{
    listening.wide=!listening.wide
    document.body.toggleAttribute('data-wide',listening.wide)
    if(listening.wide)document.documentElement.requestFullscreen?.().catch(()=>{})
    else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
    stageButton()
    dissolve()
  })
}
document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement && listening?.wide){
    listening.wide=false
    delete document.body.dataset.wide
    stageButton()
  }
})
function returnFromScreen(){
  if(listening?.wide && !panel.open) find('#action').click()
}
canvas.addEventListener('click',returnFromScreen)
addEventListener('keydown',event=>{
  if(event.key==='Escape') {
    if(document.querySelector('dialog[open]'))return
    if(customer)dismiss()
    else returnFromScreen()
  }
})
function restAt(site) {
  travel.reset()
  const titles={water:'水榭 · 许愿池',pond:'放生池',wish:'许愿树'}
  open(titles[site],'山中一刻','<p>愿停一停，还是留下一点回声？</p>')
  if(site==='water')primary('听每日一音',daily)
  if(site==='pond')primary('放一尾纸鱼',()=>listen('release','放生池 · 纸鱼归水','指尖轻点，放一尾纸鱼。','pond'))
  if(site==='wish')primary('系愿 · 还愿',wish)
  list(['摇铃','发呆','反思','祈福'].map((title,index)=>[title,()=>{
    if(index===3&&site==='wish')return wish()
    const line=['且听一声，散入水木。','云行自有时。','今日有什么，可以轻轻放下？','一点心灯，山中有应。'][index]
    listen(['self','arrival','release','blessing'][index],titles[site]+' · '+title,line,'rest')
    document.body.dataset.pauseSite=String(index)
    if(index===1)music.stop()
    if(index===0)listening.ring()
    if(index===3) {
      state.step='给惦念的人捎一声好'
      state.written||='岁岁安和'
      garden.waters.illuminate(elapsed)
    }
    if(site==='pond'&&index!==1)garden.waters.release(elapsed)
    if(site==='wish'&&index===0)garden.waters.illuminate(elapsed)
    if(index===0||index===3)echoGarden(index)
  }]))
}
function echoGarden(kind){
  const effect=find('#echo')
  effect.className=kind?'to-sky':'to-water'
  effect.getAnimations().forEach(animation=>animation.cancel())
  effect.animate([{opacity:0,transform:'translate(-50%,-50%) scale(.25)'},{opacity:.93,offset:.24},
    {opacity:0,transform:'translate(-50%,'+(kind?'-260%':'-50%')+') scale(2.4)'}],{duration:2700,easing:'ease-out'})
}
function wish() {
  travel.reset()
  open('把心愿系在树上','一愿一灯','<label>心愿<input id="wish" maxlength="36" placeholder="只留在本次游山中"></label>')
  const wishField = find('#wish')
  wishField.value = state.written
  const option = select('愿景','purpose',['丰足','平安','顺遂','事业','康宁','姻缘'],state.purpose??1)
  const chosen=catalogue.filter(product=>collected.has(product.item))
  const keepsake=chosen.length?select('随愿信物','keepsake',['不带信物',...chosen.map(product=>product.item)],chosen.indexOf(state.carried)+1):null
  primary(state.written?'再添一盏灯':'系愿 · 听音',()=>{
    state.carried=chosen[(keepsake?.selectedIndex??0)-1]
    state.purpose=option.selectedIndex
    state.written = wishField.value.trim() || wishes[option.selectedIndex]
    state.collection.add('许愿树 · 红绳')
    state.step=['把今天的一笔开销记清楚','给牵挂的人报个平安','选一件拖延的小事，先做五分钟','写下明天最重要的一件事','今晚给自己留半小时休息','认真听对方说完一句话'][option.selectedIndex]
    garden.waters.illuminate(elapsed,state.carried?.tint)
    echoGarden(3)
    listen(['wealth','blessing','spring','summer','winter','love'][option.selectedIndex],
      state.carried?'愿灯 · '+state.carried.tune:'愿灯已亮',wishes[option.selectedIndex],'wish')
    if(state.carried)music.motif(state.carried.notes)
  })
  if(state.written && state.step)primary('记下践行 · '+state.step,()=>{
    state.step=''
    panel.close()
    toast('红绳还在，愿你一步步走近心愿。')
  })
  if(state.written) primary('解下心愿 · 还愿',()=>{
    state.written=''
    state.carried=null
    state.collection.delete('许愿树 · 红绳')
    panel.close()
    toast('愿你把心意带回生活。')
  })
}
function market(theme=currentFair) {
  panel.close()
  dismiss()
  music.stop()
  const switching=world===street
  if(world===garden)savedGarden.copy(player.position)
  if(!street || street.fair!==theme){
    if(switching)arrive(garden,savedGarden)
    discard(street)
    street=makeWorld(null,theme)
  }
  currentFair=theme
  lastStrike=-100
  music.unlock()
  arrive(street,new T.Vector3(0,.045,fairway.gate))
  music.bell(440)
  toast(fairs[theme][0]+' · '+fairs[theme][2])
  dissolve()
}
function dismiss() {
  if(!customer)return
  customer=null
  delete document.body.dataset.counter
  find('#counter').hidden=true
  lastLabel=''
  snap=true
}
function playItem(product){
  music.motif(product.notes)
  toast((music.enabled?'正在听':'已静音')+' · 《'+product.tune+'》')
}
function collect(product) {
  collected.add(product.item)
  state.carried=product
  let saved=true
  try{localStorage.setItem('tingyu:v8:goods',JSON.stringify([...collected]))}catch{saved=false}
  playItem(product)
  toast('已收入随身匣 · '+product.item+(saved?'':'（本次有效）'))
}
function trade(spot) {
  travel.reset()
  gesture=null
  const product=spot.shop
  customer=spot
  player.position.set(spot.x,.045,spot.z)
  player.rotation.y=spot.yaw+Math.PI
  world.director.face(spot.yaw)
  document.body.dataset.counter=''
  const pane=find('#counter')
  pane.hidden=false
  pane.querySelector('small').textContent=product.name+' · '+product.keeper+'　/　试藏不收费'
  pane.querySelector('strong').textContent=product.item+' · 《'+product.tune+'》'
  pane.querySelector('p').textContent=product.line
  const buy=makeButton(collected.has(product.item)?'带去许愿':'收入匣',()=>{
    if(collected.has(product.item)){
      state.carried=product
      home()
      walkTo(garden.spot('wish'))
      return
    }
    collect(product)
    buy.textContent='带去许愿'
    pane.querySelector('p').textContent='已入随身匣。去许愿树下，听这段旋律再响一次。'
  })
  buy.className='action'
  pane.querySelector('div').replaceChildren(makeButton('试听',()=>playItem(product)),buy,makeButton('下一摊',()=>{
    dismiss()
    walkTo(world.spot(product.index===7?'custom':shops[product.index+1].id))
  }),makeButton('继续逛',dismiss))
  dissolve()
}
function custom() {
  const fair=fairs[currentFair], product=specials[currentFair]
  open(fair[0],'岁时台 · '+fair[1],'<p>'+fair[2]+'</p>')
  const done=()=>{
    panel.close()
    collect(product)
    gesture={kind:'ring',start:elapsed,bearing:world.director.yaw}
  }
  if(currentFair===3){
    content.insertAdjacentHTML('beforeend','<p>有鳞不在水中游，烛火一点满街走。猜一件节物。</p>')
    list([['金鱼灯',done],['荷花盏',()=>{find('#content p').textContent='再想想，谁的身上有鳞片？'}]])
  }else if(currentFair===2){
    list(['艾叶','菖蒲'].map((herb,index)=>[herb,()=>{
      music.bell(index?392:440)
      open('系一只香囊','端午 · '+herb,'<p>香草入袋，红、黄、青、白、黑五线相合。</p>')
      primary(fair[3],done)
    }]))
  }else{
    primary(currentFair?'蘸一抹朱红':'取一方山印',()=>{
      music.bell(329.63)
      open(fair[0],'岁时台 · 手作','<div class="seal">'+fair[5]+'</div>')
      primary(fair[3],done)
    })
  }
}
find('#season').onclick=()=>{
  dismiss()
  travel.reset()
  open('赶一回节日集','岁时预演 · 农历','<p>常日八铺开门，节日到长街尽头的岁时台做手作。可提前预览。</p>')
  list(fairs.map(([name,dates],index)=>[name,()=>market(index),dates+' · '+fairs[index][4]]))
  primary('去岁时台',()=>walkTo(street.spot('custom')))
}
function perform(id) {
  const spot=world.spot(id)
  if(id==='main'||id==='ticket') showTicket()
  else if(id==='market') market()
  else if(['water','pond','wish'].includes(id)) restAt(id)
  else if(id==='self') showProfiles()
  else if(id==='first') personal(identities[0])
  else if(id==='annex') personal(identities[43])
  else if(id==='stage'){
    open('四时乐台','山水入弦　／　择一场听','')
    list([['迎春 · 泉声','spring'],['长夏 · 溪行','summer'],['清秋 · 归舟','autumn'],['冬夜 · 潮音','winter']].map(([title,key])=>[title,()=>playStage(key),tracks[resolveTrack(key,music.version)].title]))
    primary('太岁赐福 · 入主殿听礼乐',()=>showTicket())
  }
  else if(id==='custom') custom()
  else if(id==='drum') {
    if(elapsed-lastStrike<.52)return
    lastStrike=elapsed
    music.unlock()
    music.drum(.16,true)
    music.drum(.093,false,.34)
    music.drum(.085,false,.51)
    music.drum(.12,true,.85)
    music.bell([523.25,587.33,659.25,783.99][currentFair],.037,.87)
    if(!gesture?.show)dissolve()
    player.position.set(spot.x,.045,spot.z)
    player.rotation.y=1.36
    lamb.position.set(spot.x+.11,.045,spot.z-1.1)
    gesture={kind:'dance',start:elapsed,show:true}
  }
  else if(id==='return') home()
  else if(spot?.shop) trade(spot)
  else if(spot?.profile) personal(spot.profile)
}
function journal(){
  open('六十盏灯的来处','提灯人的山居志','<p>山里有六十盏岁灯。每年一盏升入主帐，照看这一年的山客。其余五十九盏，留在五座音谷里，等人来听自己出生那年的回声。</p><p>今年的故事从丁未的朱灯讲起。灯影落在水里，便成了天河。西街的匠人把水声收进一张笺、一只袋、一枚铃。带一件到树下，系愿时就能听见它。</p><p>有空时来水榭听今日一音。逢节去岁时台做手作，天晚了，就到四时乐台看一场山水入弦。</p>')
  primary('翻开俯瞰图',()=>{panel.close();showMap()})
}
function gestures() {
  travel.reset()
  open('山客 · '+state.identity.animal,'太岁赐衣　/　'+state.day.name+' · '+dressFor(state.day).colorName,'')
  primary('更衣 · 选生肖与日柱',()=>showTicket(true))
  primary('丁未岁卡 · '+state.attuned.label,()=>viewCard(state.attuned))
  list([['看看自己','portrait'],['挥手','wave'],['作揖','salute'],['鞠躬','bend'],['跳舞','dance'],['摇铃','ring']].map(([title,kind])=>[title,()=>{
    panel.close()
    gesture = {kind,start:elapsed,bearing:world.director.yaw}
    if(kind==='ring') music.chime()
  }]))
  primary('打开随身匣',()=>{
    open('随身匣','藏品留在本机 · 心愿只留本次','')
    const goods = document.createElement('p')
    goods.textContent = [...state.collection].join('　·　')||(collected.size?'轻触藏品，重听它的声音。':'还没有藏品。')
    content.append(goods)
    if(collected.size)list(catalogue.filter(product=>collected.has(product.item)).map(product=>[
      product.item,()=>{state.carried=product;playItem(product);find('#content p').textContent='已选「'+product.item+'」 · 可带到许愿树下。'},'《'+product.tune+'》'
    ]))
    if(collected.size)primary('带去许愿',()=>{
      state.carried??=catalogue.find(product=>collected.has(product.item))
      if(world!==garden)home()
      walkTo(garden.spot('wish'))
    })
    if(state.written) {
      const note = document.createElement('p')
      note.textContent = state.written
      content.append(note)
    }
    primary(world===street?'回主园':'去烟火市集',()=>{
      if(world===street)return home()
      if(world!==garden)home()
      walkTo(garden.spot('market'))
    })
  })
}
find('#act').onclick = ()=>{
  gestures()
  if(state.completed)primary('四柱纳音 · 听音地图',personalMap)
  primary('读提灯人的山居志',journal)
}
find('#face').onclick = ()=>{
  if(['entry','incense','offering','respect','bow','guide','settle'].includes(document.body.dataset.phase)) return
  ceremony.portrait()
  find('#face').textContent = find('#face').textContent==='近景'?'全景':'近景'
  dissolve()
}
function contextual(spot,goal) {
  find('#quick-hall').hidden=world!==garden||!!goal||spot?.id==='main'||spot?.id==='ticket'
  const label = gesture?.kind==='portrait'?'回到身后':goal?'停步':spot?'进入'+spot.name:
    world===garden?(state.completed?'去水榭坐坐':'循灯去主帐'):world===street?'逛八铺':'另寻一帐'
  if(lastLabel===label)return
  lastLabel=label
  const area=world===garden?'听雨山居':world===street?fairs[currentFair][0]:world.residents[0].element+'音谷'
  find('#location').textContent=(spot?.name || area)+'　·　'+(world===street?(spot?area:'八铺一台'):'丁未预演')
  if(gesture?.kind==='portrait')action(label,()=>{player.rotation.y=gesture.bearing+Math.PI;gesture=null;dissolve()})
  else if(goal)action('停步',travel.stop)
  else if(spot){
    const labels={main:'入主帐 · 领票',ticket:'领票选席',water:'听每日一音',market:'逛烟火市集',wish:'系心愿',self:'进本命帐',stage:'入座听四时乐会',pond:'放一尾纸鱼',return:'回主园',custom:fairs[currentFair][3]}
    labels.drum='应鼓起舞'
    action(spot.shop?'找'+spot.shop.keeper+' · '+spot.shop.item:labels[spot.id]||'入帐 · '+spot.name,()=>perform(spot.id))
  }else if(world===street)action('逛八铺 · '+fairs[currentFair][0],showMap)
  else if(world!==garden) action(label,showProfiles)
  else action(label,()=>walkTo(garden.spot(state.completed?'water':'main')))
}
function fixedFrame(eye,target,field) {
  camera.position.copy(eye)
  camera.lookAt(target)
  camera.fov=field
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
function privateFrame(){
  player.userData.expression(listening.prelude?'pray':'peace')
  const {since,greet,prelude,ringTime,profile}=listening
  if(prelude){
    const progress=greet==null?0:Math.min(1,(elapsed-greet)/1.9)
    chamber.update(camera,elapsed,greet==null?'idle':'bow',progress)
    if(progress===1 && !listening.ready){
      listening.ready=true
      action(listening.theme?'听'+listening.theme.theme+' · '+listening.theme.tone+'音':'选一段本命音',chooseSong)
    }
    return
  }
  const ring=elapsed-ringTime
  const sit=Math.min(1,(elapsed-since)/1.74)
  chamber.update(camera,elapsed,ring<1.42?'sitRing':'sit',ring<1.42?ring/1.42:sit)
  if(sit>=1 && !listening.ready){
    listening.ready=true
    action('轻摇一铃',listening.ring)
  }
  if(paused)return
  const {song}=music
  meter(listening.title,song.currentTime/(song.duration||1))
  if(song.currentTime>5 && !listening.complete)cue()
  if(song.ended && !listening.complete){
    listening.complete=true
    cue('收音 · '+profile.nayin,listening.words)
    action('收音归山',()=>{
      state.collection.add(profile.name+' · 本命音记')
      leave()
      music.bell(392)
    })
  }
}
function outsideFrame(delta) {
  const {moving,focus,goal} = listening || customer ? {} : travel.update(delta)
  const nearby = travel.nearest()
  player.userData.expression(listening?.mode==='wish'?'pray':listening?'peace':gesture?.kind==='dance'||world===street&&currentFair?'festival':world===street||gesture?.kind==='wave'?'joy':'idle')
  if(!listening&&elapsed>=nextSunset&&!panel.open)find('#light').onclick()
  if(moving)gesture=null
  world.animate(elapsed,player.position,customer,world===street?{
    play:panel.open?null:music.drum,strike:lastStrike,gesture:gesture?.kind,show:gesture?.show,
    progress:gesture?(elapsed-gesture.start)/(gesture.kind==='dance'?4:2.28):0
  }:undefined)
  if(customer || listening)world.director.clearCutaway(player.position)
  if(world===garden) {
    garden.waters.animate(elapsed,state.written)
    if(listening?.mode==='stage' || (player.position.z<3 && player.position.x<2))
      garden.concert.animate(elapsed,listening?.mode==='stage'?music.song.currentTime:null)
  }
  if(customer) {
    const shop=customer.shop
    const yaw=shop.yaw
    const forward=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw))
    const across=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw))
    const pivot=new T.Vector3(shop.x,0,shop.z)
    const eye=pivot.clone().addScaledVector(forward,5.69).addScaledVector(across,1.32)
    const center=pivot.clone().addScaledVector(forward,1.28).addScaledVector(across,.31)
    const portraitScreen=camera.aspect<.82
    eye.y=portraitScreen?2.11:2.27
    center.y=portraitScreen?1.19:1.68
    fixedFrame(eye,center,portraitScreen?76:61)
    player.position.copy(pivot).addScaledVector(forward,3.04).addScaledVector(across,-.8)
    player.position.y=.045
    lamb.position.copy(player.position).addScaledVector(across,-.84)
    player.userData.pose(elapsed,'idle',.5)
    lamb.userData.pose(elapsed,'sit',1)
    return
  }
  world.target.visible = !!goal
  if(goal) {
    world.target.position.set(goal.x,.078,goal.z)
    world.target.scale.setScalar(1.06+.19*Math.sin(elapsed*5))
  }
  const position = player.position
  const inTent = world===garden && Math.hypot(position.x,position.z-mainTent)<mainRadius+.15
  position.y = inTent?.153:.045
  if(world===garden) {
    for(const {left,north,south,width} of crossings) {
      if(Math.abs(position.x-left)<width/2 && position.z>=north && position.z<=south)
        position.y += .066*Math.sin(Math.PI*(position.z-north)/(south-north))
    }
  }
  let pose = moving?'walk':'idle', ratio=.5, mode='walk'
  if(gesture) {
    const age = elapsed-gesture.start
    if(gesture.kind==='portrait') {
      mode = 'portrait'
      player.rotation.y = gesture.bearing
    } else {
      ratio = Math.min(1,age/(gesture.kind==='dance'?4:2.28))
      pose = gesture.kind
      if(pose==='bend') {
        pose = 'idle'
        player.rotation.x = .66*Math.sin(ratio*Math.PI)**2
      }
      if(pose==='salute') {
        pose = 'bow'
        ratio = .185*Math.sin(ratio*Math.PI)
      }
      if(age>2.28 && gesture.kind!=='dance' || age>=4){
        if(gesture.show){
          player.rotation.y=-Math.PI/2
          dissolve()
        }
        gesture=null
      }
    }
  }
  if(gesture?.kind!=='bend') player.rotation.x = 0
  if(listening) {
    pose='sit'
    ratio = Math.min(1,(elapsed-listening.since)/.98)
    if(listening.mode==='daily') {
      const step = T.MathUtils.smoothstep(elapsed-listening.since,0,1.74)
      const start = listening.returnTo
      position.set(T.MathUtils.lerp(start.x,pavilionSite.x+1.28,step),T.MathUtils.lerp(start.y,.47,step),T.MathUtils.lerp(start.z,pavilionSite.z+1.97,step))
      if(step<1) {
        pose = 'walk'
        player.rotation.y = Math.PI - step**4*(Math.PI-.04)
      }
      ratio = T.MathUtils.smoothstep(elapsed-listening.since,1.74,2.7)
    }
    if(listening.mode==='stage')position.copy(garden.concert.seat)
    if(!listening.ready && pose==='sit' && ratio>=1) {
      listening.ready = true
      if(listening.mode==='pond')action('再放一尾',()=>{
        garden.waters.release(elapsed)
        listening.ring()
      })
      else if(listening.mode!=='stage')action('轻摇一铃',listening.ring)
    }
    if(pose==='sit' && elapsed-listening.ringTime<1.42) {
      pose = 'sitRing'
      ratio = (elapsed-listening.ringTime)/1.42
    }
    if(!paused) {
      const {song} = music
      meter(listening.title,song.currentTime/(song.duration||1))
      if((song.currentTime>5 || elapsed-listening.since>7)&& !listening.complete) cue()
      if(song.ended && !listening.complete) {
        if(listening.wide)returnFromScreen()
        listening.complete = true
        cue('余音未尽',listening.words)
        action('再听一次',()=>listen(listening.track,listening.title,listening.words,listening.mode))
      }
    }
  } else contextual(nearby,goal)
  player.userData.pose(elapsed,pose,ratio)
  const waterside = listening?.mode==='daily'
  const glide = waterside ? T.MathUtils.clamp((elapsed-listening.since)/2.72,0,1) : 0
  if(waterside) mode = 'waterside'
  const petAngle = player.rotation.y-Math.PI
  const petLeft = position.x+T.MathUtils.lerp(Math.cos(petAngle)*1.04-Math.sin(petAngle)*.4,-1.04,glide)
  const petDepth = position.z+T.MathUtils.lerp(-Math.sin(petAngle)*1.04-Math.cos(petAngle)*.4,.1,glide)
  const offset = Math.hypot(petLeft-lamb.position.x,petDepth-lamb.position.z)
  const factor = 1-Math.exp(-delta*5.5)
  const look = offset>.14 ? Math.atan2(petLeft-lamb.position.x,petDepth-lamb.position.z) :
    player.rotation.y + (mode==='portrait'?.42:-.42)
  const gap = look-lamb.rotation.y
  lamb.rotation.y += Math.atan2(Math.sin(gap),Math.cos(gap))*(1-Math.exp(-delta*8))
  lamb.position.x += factor*(petLeft-lamb.position.x)
  lamb.position.z += factor*(petDepth-lamb.position.z)
  lamb.position.y = listening?.mode==='daily'?Math.min(.203,position.y):position.y
  lamb.userData.pose(elapsed,offset>.21?'walk':listening?'sit':'idle',1)
  if(gesture?.show){
    const narrow=camera.aspect<.82
    world.director.clearCutaway(position)
    fixedFrame(new T.Vector3(drum.x+(narrow?7.9:6.4),2.56,drum.z+2.08),
      new T.Vector3(drum.x+.77,1.59,drum.z+.05),narrow?77:54)
  }
  else if(listening?.mode==='stage')garden.concert.frame(camera,listening.wide)
  else if(listening?.mode==='pond')fixedFrame(
    new T.Vector3(pond.x+1.49,3.91,pond.z+2.46),new T.Vector3(pond.x-.1,.31,pond.z-1.99),camera.aspect<.8?75:57)
  else {
    world.director.update(delta,{mode,player:position,point:focus,time:elapsed,snap,progress:glide})
    if(document.body.dataset.pauseSite==='1'){
      const spread=T.MathUtils.smoothstep(elapsed-listening.since,0,6)
      camera.translateZ(1.35*spread)
      camera.position.y+=spread*.38
      camera.updateMatrixWorld()
    }
  }
}
if(document.body.dataset.start==='meadow')arrive(garden,new T.Vector3(0,.045,6.8))
const requestedTent=new URLSearchParams(location.search).get('tent')
const preview=identities.find(item=>item.name===requestedTent)
if(preview)personal(preview)
else if(location.hash==='#hall'){
  arrive(garden,new T.Vector3(0,.045,6.8))
  showTicket()
}
find('#quick-hall').onclick=()=>showTicket()
let last = performance.now()
function frame(now) {
  const delta = Math.max(0,Math.min(.066,(now-last)/1000))
  last = now
  if(!document.hidden) {
    if(!paused) elapsed += delta
    if(atlas.active())atlas.draw()
    else {
      if(inside){
        ceremony.update(delta,world.director,snap,camera)
        const signals=ceremony.film()
        if(signals){
          projection.show(ceremony.scene,identities[43],false)
          projection.update(camera,signals.clock,signals)
        }
      }
      else if(listening?.mode==='private'){
        privateFrame()
        if(!listening.prelude && elapsed-listening.since>=1.74) {
          projection.show(chamber.scene,listening.profile,true)
          projection.update(camera,elapsed,{sinceRing:elapsed-listening.ringTime})
        }
      }
      else outsideFrame(paused?0:delta)
      if(!snap && !inside && !listening && !customer)atlas.drawMini(world,player.position)
      if(!projection.expanded)renderer.render(inside?ceremony.scene:listening?.mode==='private'?chamber.scene:world.scene,camera)
    }
    if(snap) {
      snap = false
      find('#load').hidden = true
    }
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
