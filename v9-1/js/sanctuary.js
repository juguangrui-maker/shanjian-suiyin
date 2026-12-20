import * as T from './three.module.js'
import { JIAZI } from './jiazi-data.js'
import { paint } from './textile.js'
import { makeLamb } from './characters.js'
import { signs } from './destiny.js'

const {smoothstep,lerp} = T.MathUtils
const vec = (...coords)=>new T.Vector3(...coords)
const sides = [-1,1]
const gold = 0xf2b65b, honey = 0xffdf93, jade = 0x79d5b6, deep = 0x164943
const red = 0xb23320, lacquer = 0x71241e, pearl = 0xffedc8
const states = Object.keys(signs)
const font = '"Songti SC","STSong","Noto Serif CJK SC",serif'

export function group(parent,name,left=0,top=0,depth=0) {
  const root = new T.Group()
  root.name = name
  root.position.set(left,top,depth)
  parent.add(root)
  return root
}

export function ornaments(root,{part,gilt}) {
  const place = (shape,color,center,size,finish,rotation=0)=>
    part(shape,color,vec(...center),size,rotation,finish,root)
  const box = (color,center,size,finish)=>place('box',color,center,size,finish)
  const oval = (color,center,size,finish)=>place('ball',color,center,size,finish)
  function rod(color,start,end,radius,finish=gilt) {
    const from = vec(...start), to = vec(...end)
    const axis = to.clone().sub(from)
    const height = axis.length()
    const rotation = new T.Quaternion().setFromUnitVectors(vec(0,1,0),axis.normalize())
    part('beam',color,from.lerp(to,.5),[radius,height,radius],rotation,finish,root)
  }
  return {place,box,oval,rod}
}

function seatGuardian(guardian) {
  const mesh = guardian.getObjectByProperty('isSkinnedMesh',true)
  const skirt = guardian.getObjectByName('skirt')
  const waist = guardian.getObjectByName('waist')
  if(!mesh || !skirt || !waist) return
  const joint = mesh.skeleton.bones.indexOf(skirt)
  const {position,skinIndex} = mesh.geometry.attributes
  const drop = .39
  for(let index=0;index<position.count;index++) {
    if(skinIndex.getX(index)!==joint) continue
    const height = position.getY(index)
    const lap = smoothstep(height,.74,1.53)
    const fold = smoothstep(height,.17,1.32)
    const depth = position.getZ(index)
    const width = position.getX(index)
    const knee = Math.exp(-((Math.abs(width)-.37)**2)/.072)*smoothstep(depth,.02,.47)
    const drape = .81*(1-fold)+.45*fold*(1-lap)
    position.setXYZ(index,width*(.93+.07*lap),height-drop*lap+.064*knee*fold*(1-lap),
      depth*(.76+.24*lap)+drape+.14*knee*(1-lap))
  }
  waist.position.y -= drop
  position.needsUpdate = true
  mesh.geometry.computeVertexNormals()
}

function makeThrone(scene,guardian,kit) {
  seatGuardian(guardian)
  const chair = group(scene,'玉阙·朱漆宝座',0,guardian.position.y,guardian.position.z)
  const {box,oval,rod} = ornaments(chair,kit)
  const {gilt} = kit
  box(lacquer,[0,-.12,.23],[3.22,.18,2.48])
  box(gold,[0,-.025,.23],[3.25,.034,2.51],gilt)
  box(deep,[0,-.003,.23],[3.12,.024,2.39])
  box(red,[0,.69,-.28],[2.68,.26,1.43])
  for(const top of [.57,.82]) box(gold,[0,top,-.28],[2.74,.055,1.47],gilt)
  oval(0xd8542f,[0,.86,-.24],[1.33,.167,.74])
  box(lacquer,[0,1.98,-.762],[2.73,2.94,.21])
  box(gold,[0,2.02,-.641],[2.53,2.65,.059],gilt)
  box(red,[0,2.02,-.598],[2.4,2.52,.06])
  oval(gold,[0,2.34,-.553],[1.16,1.3,.076],gilt)
  oval(deep,[0,2.34,-.513],[1.09,1.23,.071])
  box(gold,[0,3.42,-.735],[3.08,.106,.36],gilt)
  box(red,[0,3.513,-.74],[3.16,.115,.31])
  for(const side of sides) {
    const left = side*1.23
    for(const depth of [-.74,.107]) {
      const top = depth<0?3.61:1.43
      rod(red,[left,0,depth],[left,top,depth],.127,kit.matte)
      for(const level of [.09,.48,top-.09,top]) {
        rod(gold,[left,level-.038,depth],[left,level+.038,depth],.159)
      }
      oval(jade,[left,top+.113,depth],[.136,.167,.136])
      oval(honey,[left-.038,top+.186,depth+.093],[.044,.04,.031],gilt)
    }
    box(jade,[side*1.04,2.26,-.537],[.104,1.84,.07])
    for(let index=0;index<7;index++) {
      oval(gold,[side*1.04,1.48+index*.26,-.481],[.049,.049,.031],gilt)
    }
    box(red,[left,1.39,-.31],[.262,.174,1.07])
    box(gold,[left,1.46,-.31],[.297,.063,1.1],gilt)
    box(jade,[left,1.517,-.31],[.211,.066,1.02])
    for(let step=0;step<8;step++) {
      const crest = index=>[side*index*.198,3.56+.36*Math.cos(index*Math.PI/14)**2,-.739]
      rod(gold,crest(step),crest(step+1),.06)
    }
    for(let index=0;index<3;index++) {
      oval(index===1?jade:gold,[side*(.54+.178*index),3.594,-.717],[.141,.208-index*.046,.107],gilt)
    }
  }
  oval(gold,[0,3.86,-.69],[.29,.292,.149],gilt)
  oval(jade,[0,3.86,-.589],[.212,.214,.102])
  return chair
}

function makeSpirit(scene,kit) {
  const cloud = group(scene,'瑞云·临座仙羊',-2.83,1.49,-7.9)
  cloud.scale.setScalar(1.53)
  const {oval,rod,place} = ornaments(cloud,kit)
  const {gilt,glow,halo} = kit
  const lamb = makeLamb('母','羊')
  lamb.name = '丁未·护殿仙羊'
  lamb.rotation.y = .48
  lamb.scale.setScalar(1.38)
  cloud.add(lamb)
  oval(deep,[0,-.198,0],[.65,.148,.57])
  oval(gold,[0,-.141,0],[.69,.118,.599],gilt)
  oval(pearl,[0,-.099,0],[.64,.112,.561])
  for(let index=0;index<12;index++) {
    const angle = index*Math.PI/6
    const left = Math.cos(angle)*.585, depth = Math.sin(angle)*.478
    const radius = index%2?.184:.24
    oval([0x98dfcd,0xffcbac,0xc6c5f6,pearl][index%4],[left,-.122,depth],[radius,.151,radius])
    oval(honey,[left,-.208,depth],[radius,.091,radius],gilt)
  }
  for(const side of sides) {
    rod(gold,[side*.52,-.229,.24],[side*.52,-.456,.24],.012)
    oval(jade,[side*.52,-.416,.24],[.052,.086,.052])
  }
  place('wire',honey,[0,.599,-.446],[.743,.743,.743],glow)
  place('wire',gold,[0,.599,-.455],[.797,.797,.797],gilt)
  for(let index=0;index<24;index++) {
    const angle = index*Math.PI/12
    const jewel = index%3===0
    const radius = jewel?.044:.018
    oval(jewel?jade:honey,[.797*Math.cos(angle),.599+.797*Math.sin(angle),-.448],
      [radius,radius,radius],jewel?gilt:glow)
  }
  place('plane',0xffb548,[0,.599,-.463],[2.49,2.49,1],halo)
  const seal = group(cloud,'未羊·金线',0,.62,-.391)
  const thread = new T.MeshBasicMaterial({color:0xffda74})
  for(const side of sides) {
    const horn = [[0,.72],[.48,.95],[.889,.832],[1.035,.472],[.858,.232],
      [.678,.376],[.794,.516],[.871,.438]].map(([left,top])=>vec(side*left,top,0))
    seal.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(horn),52,.023,6),thread))
  }
  seal.visible = false
  function animate(time,phase,progress,flash) {
    cloud.position.y = 1.49+.031*Math.sin(time*1.72)+.08*flash
    lamb.userData.pose(time,phase==='bow'?'sit':'idle',Math.sin(progress*Math.PI))
    lamb.rotation.y = .48+.047*Math.sin(time*.65)+(phase==='halo'?.29:0)
    seal.scale.setScalar(1+.038*Math.sin(time*2.8)+.11*flash)
  }
  function mark(value) {
    seal.visible = !!value
    lamb.userData.seal(value)
  }
  return {animate,mark,lamb}
}

export function silk(root,name,map,width,height,left,top,depth) {
  const mesh = new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}))
  mesh.name = name
  mesh.position.set(left,top,depth)
  root.add(mesh)
  return mesh
}

const inks = {金:'#ffda8a',木:'#a5e3b6',水:'#9cd8ff',火:'#ffaa87',土:'#edc696'}
function tablet(brush,profile,accent,animal) {
  const selected = !!accent
  brush.fillStyle = selected?'#ffe6a3':'#133c40'
  brush.fillRect(0,0,256,160)
  brush.strokeStyle = selected?'#8f391b':'#bf924d'
  brush.lineWidth = selected?6:3
  brush.strokeRect(7,7,242,146)
  brush.fillStyle = accent || inks[profile.element]
  brush.fillRect(18,19,5,122)
  brush.textAlign = 'center'
  brush.fillStyle = selected?'#74271a':'#fff0c7'
  brush.font = 'bold 65px '+font
  brush.fillText(profile.name,132,78)
  brush.font = 'bold 44px '+font
  brush.fillStyle = selected?'#173f3f':inks[profile.element]
  brush.fillText(profile.nayin,132,134)
  if(animal) {
    brush.fillStyle = '#a93223'
    brush.fillRect(199,23,39,42)
    brush.fillStyle = '#fff1ce'
    brush.font = 'bold 31px '+font
    brush.fillText(animal,218,55,38)
  }
}

function makeWing(scene,side,kit) {
  const west = side<0
  const root = group(scene,west?'西翼·甲子至癸巳':'东翼·甲午至癸亥',side*10.25,3.06,-5.1)
  root.rotation.y = -side*.93
  const {gilt,shadow} = kit
  const {box,rod,oval} = ornaments(root,kit)
  const profiles = JIAZI.slice(west?0:30,west?30:60)
  const panels = paint(1280,960,brush=>{
    profiles.forEach((profile,index)=>{
      brush.save()
      brush.translate(index%5*256,Math.floor(index/5)*160)
      tablet(brush,profile)
      brush.restore()
    })
  })
  const panel = silk(root,'六十甲子·纳音',panels,5.2,3.9,0,0,0)
  panel.userData.numbers = profiles.map(profile=>profile.number)
  box(lacquer,[0,0,-.097],[5.46,4.12,.17])
  for(const end of sides) {
    box(gold,[0,end*1.98,0],[5.54,.059,.104],gilt)
    rod(red,[end*2.68,-3.06,0],[end*2.68,2.25,0],.104,kit.matte)
    oval(jade,[end*2.68,2.26,0],[.14,.168,.14])
    rod(gold,[end*2.68,-3.06,0],[end*2.68,-2.85,0],.19)
  }
  const bags = []
  for(let index=0;index<3;index++) {
    const left = (index-1)*1.59
    const state = states[index+(west?0:3)]
    const [thread,practice] = signs[state]
    rod(gold,[left,-2,0],[left,-2.36,0],.016)
    oval(red,[left,-2.525,0],[.352,.308,.194])
    oval(lacquer,[left,-2.262,0],[.245,.109,.159])
    oval(gold,[left,-2.334,0],[.221,.041,.17],gilt)
    for(const end of sides) {
      oval(thread,[left+end*.124,-2.325,.156],[.115,.044,.049])
      rod(gold,[left+end*.264,-2.491,.073],[left+end*.276,-2.831,.073],.011)
      oval(thread,[left+end*.276,-2.847,.073],[.038,.094,.038])
    }
    const brocade = paint(192,192,brush=>{
      brush.fillStyle = '#932416'
      brush.fillRect(0,0,192,192)
      brush.strokeStyle = thread
      brush.lineWidth = 9
      brush.strokeRect(5,5,182,182)
      brush.fillStyle = '#ffde92'
      brush.font = 'bold 105px '+font
      brush.textAlign = 'center'
      brush.fillText(state,96,103)
      brush.font = 'bold 51px '+font
      brush.fillText(practice,96,164)
    })
    const badge = silk(root,'福袋·'+state,brocade,.354,.354,left,-2.566,.197)
    const light = beacon(1.66,1.42,.209)
    light.position.set(left,-2.48,.209)
    bags.push({state,badge,light,thread})
  }
  function beacon(width,height,depth) {
    const sprite = new T.Sprite(new T.SpriteMaterial({map:shadow,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending}))
    sprite.position.z = depth
    sprite.scale.set(width,height,1)
    sprite.visible = false
    root.add(sprite)
    return sprite
  }
  const selected = silk(root,'本命年柱',paint(256,160,()=>{}),1.04,.65,0,0,.018)
  selected.visible = false
  const rim = beacon(2.32,1.54,.024)
  function attune(number,type,types,animal,color) {
    const index = profiles.findIndex(profile=>profile.number===number)
    for(const bag of bags) {
      bag.light.visible = bag.state===type || types.includes(bag.state)
      bag.light.material.color.set(bag.state===type?color:bag.thread)
      bag.badge.scale.setScalar(bag.light.visible?1.12:1)
    }
    selected.visible = rim.visible = index>=0
    if(index<0) return null
    const map = selected.material.map
    tablet(map.image.getContext('2d'),profiles[index],color,animal)
    map.needsUpdate = true
    selected.position.set((index%5-2)*1.04,(2.5-Math.floor(index/5))*.65,.018)
    rim.position.copy(selected.position)
    rim.position.z += .006
    rim.material.color.set(color)
    return selected.getWorldPosition(vec())
  }
  function animate(time,flash) {
    for(const bag of bags) bag.light.material.opacity = .64+.16*Math.sin(time*2.61)+.18*flash
    rim.material.opacity = .22+.06*Math.sin(time*2.61)+.1*flash
  }
  return {animate,attune}
}

export function makeSanctuary(scene,guardian,kit) {
  const chair = makeThrone(scene,guardian,kit)
  const spirit = makeSpirit(scene,kit)
  const wings = sides.map(side=>makeWing(scene,side,kit))
  const rays = new T.Mesh(new T.RingGeometry(.973,1,120),new T.MeshBasicMaterial({
    color:0xffdb77,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  rays.name = '赐福·金轮'
  rays.position.set(0,3.94,-9.49)
  rays.visible = false
  scene.add(rays)
  let blessed = -Infinity
  function attune({number=0,animal='',type='',types=[],color='#ffe39c'}={}) {
    let target = null
    for(const wing of wings) target = wing.attune(number,type,types,animal,color) || target
    return target
  }
  function animate(time,phase,progress) {
    const age = time-blessed
    const flash = smoothstep(age,0,.25)*(1-smoothstep(age,.32,2.6))
    rays.visible = flash>0
    if(rays.visible) {
      rays.scale.setScalar(lerp(1.55,3.64,smoothstep(age,0,2.6)))
      rays.material.opacity = flash
    }
    spirit.animate(time,phase,progress,flash)
    for(const wing of wings) wing.animate(time,flash)
    return flash
  }
  function prepare(classic) {
    chair.visible = !classic
    blessed = -Infinity
    rays.visible = false
    spirit.mark(false)
  }
  return {prepare,animate,attune,bless(clock){blessed=clock},seal:spirit.mark,spirit:spirit.lamb}
}
