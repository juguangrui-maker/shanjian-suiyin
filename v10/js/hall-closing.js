import * as Three from './three.module.js'
import { paint } from './textile.js'
import { group,ornaments,silk } from './sanctuary.js'

const {smoothstep,lerp,clamp} = Three.MathUtils
const vec = (...coords)=>new Three.Vector3(...coords)
const sides = [-1,1]
const gold = 0xf4bc62, jade = 0x75dfc8, red = 0xb32d1b, ink = 0x153e40, wood = 0x62291e
const font = '"Songti SC","STSong","Noto Serif CJK SC",serif'
const stages = ['finish','gong','echo','bag','crown','halo','tag','takeBell','three','farewell']
const rackLeft = 4.42, railDepth = -4.78
const bellLeft = -4.46
const up = vec(0,1,0)

function inscription(root,words,width,height,left,top,depth,scarlet=false) {
  const map = paint(Math.round(240*width/height),240,(brush,across,tall)=>{
    brush.fillStyle = scarlet?'#ac2e17':'#123a39'
    brush.fillRect(0,0,across,tall)
    brush.strokeStyle = brush.fillStyle = '#ffe3a0'
    brush.lineWidth = 7
    brush.strokeRect(6,6,across-12,tall-12)
    brush.lineWidth = 2
    brush.strokeRect(16,16,across-32,tall-32)
    brush.textAlign = 'center'
    brush.textBaseline = 'middle'
    brush.font = 'bold 162px '+font
    brush.fillText(words,across/2,126,across-54)
  })
  return silk(root,words,map,width,height,left,top,depth)
}

function frame(root,kit,span,top,title) {
  const {box,rod,oval} = ornaments(root,kit)
  const {gilt,matte} = kit
  box(wood,[0,top,0],[span*2+.48,.185,.24])
  box(gold,[0,top+.09,0],[span*2+.56,.045,.254],gilt)
  box(ink,[0,top+.17,0],[span*2+.62,.102,.34])
  for(const side of sides) {
    const left = span*side
    box(ink,[left,.083,0],[.39,.16,.62])
    box(gold,[left,.184,0],[.32,.052,.52],gilt)
    rod(red,[left,.19,0],[left,top,0],.094,matte)
    for(const height of [.23,.34,top-.21,top-.106]) {
      rod(gold,[left,height,0],[left,height+.046,0],.118)
    }
    rod(gold,[left,top-.442,0],[left-side*.381,top,0],.043)
    oval(jade,[left,top+.265,0],[.087,.109,.087])
    rod(gold,[left+side*.22,top+.164,0],[left+side*.4,top+.275,0],.05)
  }
  inscription(root,title,Math.min(1.024,span*1.71),.298,0,top+.056,.183)
}

function standingBell(scene,kit) {
  const root = group(scene,'西阶·本命立钟',bellLeft,0,railDepth)
  const {gilt,matte} = kit
  frame(root,kit,1.02,2.62,'本命钟')
  const bell = group(root,'铜钟',0,2.54,0)
  const {place,oval,rod} = ornaments(bell,kit)
  const loop = new Three.Mesh(new Three.TorusGeometry(.17,.035,8,32),gilt.clone())
  loop.material.color.set(gold)
  loop.position.y = -.142
  bell.add(loop)
  const outline = [[.045,-.224],[.231,-.224],[.413,-.31],[.49,-.481],[.519,-.871],
    [.538,-1.24],[.59,-1.46],[.682,-1.604],[.687,-1.71],[.614,-1.71],[.507,-1.497],
    [.451,-1.214],[.407,-.527],[.215,-.322],[.045,-.322]]
  const bronze = new Three.MeshStandardMaterial({color:0xa6773b,metalness:.58,roughness:.37,emissive:0x281005})
  bell.add(new Three.Mesh(new Three.LatheGeometry(outline.map(([radius,height])=>new Three.Vector2(radius,height)),48),bronze))
  bronze.side = Three.DoubleSide
  for(const [height,radius] of [[-.371,.457],[-.53,.497],[-.932,.53],[-1.419,.597],[-1.662,.704]]) {
    place('drum',gold,[0,height,0],[radius,.049,radius],gilt)
  }
  for(let index=0;index<18;index++) {
    const angle = index*Math.PI/9
    for(const level of [0,1,2]) {
      const radius = .49+.011*level
      oval(gold,[radius*Math.sin(angle),-.622-.109*level,radius*Math.cos(angle)],[.039,.039,.039],gilt)
    }
  }
  oval(ink,[0,-1.18,.518],[.197,.197,.049])
  oval(gold,[0,-1.18,.551],[.16,.16,.052],gilt)
  oval(jade,[0,-1.18,.587],[.082,.082,.036])
  const mallet = group(scene,'叩钟槌')
  const handle = ornaments(mallet,kit)
  handle.rod(wood,[0,-.137,0],[0,.52,0],.032,matte)
  for(const height of [-.133,.108,.387]) handle.rod(gold,[0,height,0],[0,height+.04,0],.043)
  handle.oval(red,[0,.52,0],[.123,.123,.123])
  handle.rod(gold,[0,.48,0],[0,.56,0],.129)
  rod(wood,[0,-.31,0],[0,-1.711,0],.035,matte)
  oval(gold,[0,-1.76,0],[.097,.127,.097],gilt)
  const stamp = inscription(scene,'礼成',1.11,.572,bellLeft,3.6,railDepth+.69,true)
  stamp.material.transparent = true
  const impact = vec(bellLeft,1.36,railDepth+.747)
  const axis = vec()
  function strike(hand,age) {
    const swing = smoothstep(age,0,.12)*(1-smoothstep(age,.14,.66))
    mallet.position.copy(hand)
    axis.subVectors(impact,hand).normalize().lerp(up,1-swing).normalize()
    mallet.quaternion.setFromUnitVectors(up,axis)
    mallet.scale.y = lerp(1,hand.distanceTo(impact)/.52,swing)
  }
  function animate(phase,age) {
    const hit = phase==='finish'?age:phase==='gong'?age-.12:Infinity
    mallet.visible = phase==='gong'
    bell.rotation.x = hit>=0 && hit<3 ? -.093*Math.sin(hit*9)*Math.exp(-hit*1.6):0
    stamp.visible = phase==='finish'
    if(stamp.visible) {
      const fall = smoothstep(age,0,.4)
      stamp.position.y = 3.45-1.47*fall
      stamp.material.opacity = fall
      stamp.scale.set(1.11,.572,1).multiplyScalar(1+.1*Math.sin(Math.PI*fall))
    }
  }
  return {strike,animate,impact,root}
}

function tagMaterial(fresh) {
  const map = paint(144,352,brush=>{
    brush.strokeStyle = '#dc4630'
    brush.lineWidth = 8
    brush.beginPath()
    brush.moveTo(48,96)
    brush.lineTo(72,6)
    brush.lineTo(96,96)
    brush.stroke()
    brush.fillStyle = fresh?'#ffe9a9':'#ffce86'
    brush.fillRect(7,84,130,232)
    brush.strokeStyle = '#b0552a'
    brush.lineWidth = 4
    brush.strokeRect(15,92,114,216)
    brush.textAlign = 'center'
    brush.font = 'bold 76px '+font
    brush.fillStyle = '#842f16'
    brush.fillText('祈',72,185)
    brush.fillText('安',72,267)
    brush.fillStyle = '#c53c29'
    brush.fillRect(47,95,50,15)
    brush.fillRect(62,315,20,36)
  })
  return new Three.MeshStandardMaterial({map,side:Three.DoubleSide,alphaTest:.42,roughness:.84,
    emissive:fresh?0x68340e:0x1f0900})
}

function wishRack(scene,kit,bellModel) {
  const root = group(scene,'东阶·挂签架',rackLeft,0,railDepth)
  frame(root,kit,1.45,2.64,'许愿签')
  const {box,oval,rod} = ornaments(root,kit)
  const slots = []
  const hook = vec(-.882,1.209,.198)
  rod(gold,[hook.x,hook.y,.055],[hook.x,hook.y,hook.z],.016)
  oval(jade,[hook.x,hook.y,hook.z],[.03,.035,.023])
  for(const row of [1,2,0,3]) {
    const height = 2.315-row*.553
    box(wood,[0,height,-.017],[2.84,.07,.103])
    box(gold,[0,height,.045],[2.84,.016,.023],kit.gilt)
    for(const column of [0,-1,1,-2,2,-3,3,-4,4]) {
      const left = column*.294
      oval(gold,[left,height,.066],[.034,.034,.048],kit.gilt)
      if(row!==2 || column!==-3) slots.push(vec(left,height,.115))
    }
  }
  const tag = new Three.PlaneGeometry(.213,.52).translate(0,-.26,0)
  const past = new Three.InstancedMesh(tag,tagMaterial(false),slots.length)
  past.name = '历次许愿签'
  past.frustumCulled = false
  const pose = new Three.Object3D()
  slots.forEach((slot,index)=>{
    pose.position.copy(slot)
    pose.rotation.set(-.043,.072*Math.cos(index*1.5),.064*Math.sin(index*3.477))
    pose.updateMatrix()
    past.setMatrixAt(index,pose.matrix)
    past.setColorAt(index,new Three.Color([0xfff4cc,0xffcbbb,0xe8ffd5][index%3]))
  })
  root.add(past)
  const current = new Three.Mesh(tag,tagMaterial(true))
  current.visible = false
  current.name = '本次许愿签'
  scene.add(current)
  const tally = silk(root,'累计心愿',paint(384,96,()=>{}),.864,.216,0,.158,.109)
  tally.visible = false
  const stand = group(scene,'殿侧·领铃台',2.303,0,-4.49)
  frame(stand,kit,.448,1.572,'本命铃')
  const holder = ornaments(stand,kit)
  holder.box(red,[0,.451,0],[.953,.114,.426])
  holder.box(gold,[0,.52,0],[.977,.032,.45],kit.gilt)
  holder.rod(gold,[0,1.49,0],[0,1.329,0],.023)
  const sideBell = bellModel()
  sideBell.name = '待领本命铃'
  scene.add(sideBell)
  const origin = stand.position.clone().add(vec(0,1.154,.029))
  const first = vec(), destination = hook.clone().add(root.position)
  function showCount(total) {
    if(tally.userData.total===total) return
    tally.userData.total = total
    tally.visible = total>slots.length
    if(!tally.visible) return
    const map = tally.material.map
    const brush = map.image.getContext('2d')
    brush.fillStyle = '#71251a'
    brush.fillRect(0,0,384,96)
    brush.fillStyle = '#ffe4ab'
    brush.textAlign = 'center'
    brush.font = 'bold 61px '+font
    brush.fillText('共 '+total+' 签',192,70,360)
    map.needsUpdate = true
  }
  function setTags(value) {
    const count = Number.isFinite(value)?Math.max(0,Math.floor(value)):0
    past.count = Math.min(count,slots.length)
    root.userData.existing = count
    showCount(count+Number(current.visible))
  }
  function animate(phase,age) {
    const hung = phase==='takeBell' || phase==='three' || phase==='farewell'
    current.visible = hung
    showCount(root.userData.existing+Number(hung))
    const elapsed = phase==='takeBell'?age:10
    if(hung) {
      const hang = smoothstep(elapsed,0,.382)
      current.position.copy(first).lerp(destination,hang)
      current.position.y += .065*Math.sin(hang*Math.PI)
      current.rotation.set(-.09,-.6*(1-hang),.23*Math.sin(elapsed*9)*Math.exp(-elapsed*1.3))
    }
    sideBell.visible = !hung || elapsed<1.23
    sideBell.position.copy(origin)
    sideBell.rotation.set(0,0,.042*Math.sin(age*3))
    sideBell.scale.setScalar(1.28)
  }
  function present(hand) {
    first.copy(hand)
  }
  function receive(hand,age) {
    const take = smoothstep(age,.72,1.23)
    sideBell.position.lerp(hand,take)
    sideBell.position.y += .084*Math.sin(Math.PI*take)
    sideBell.scale.setScalar(1.28-.28*take)
  }
  function reset() {
    first.set(3.48,1.06,-4.418)
    animate('entry',0)
  }
  setTags(0)
  reset()
  return {setTags,animate,present,receive,reset,current,root,stand,sideBell}
}

function offeringBag(scene,kit) {
  const bag = group(scene,'太小岁·交福袋')
  const {oval,rod,place} = ornaments(bag,kit)
  const {gilt} = kit
  oval(red,[0,-.146,0],[.189,.184,.129])
  oval(0xe65934,[0,.013,0],[.137,.052,.078])
  oval(gold,[0,-.032,0],[.141,.027,.092],gilt)
  for(const side of sides) {
    rod(gold,[0,-.014,.079],[side*.124,-.077,.128],.009)
    oval(jade,[side*.124,-.092,.128],[.021,.03,.021])
    place('wire',gold,[side*.066,-.03,.105],[.069,.032,.062],gilt)
  }
  inscription(bag,'福',.17,.17,0,-.149,.132,true)
  inscription(bag,'太小岁',.149,.054,0,-.258,.113)
  oval(gold,[0,-.326,0],[.027,.029,.027],gilt)
  rod(red,[0,-.334,0],[0,-.409,0],.023,kit.matte)
  bag.visible = false
  return bag
}

function gate(scene,kit) {
  const doorway = group(scene,'南门·归山',0,0,15.92)
  const {box,rod,oval,place} = ornaments(doorway,kit)
  const {gilt,glow,halo} = kit
  box(wood,[0,-.069,1.84],[3.14,.14,4.1])
  box(red,[0,.009,1.84],[2.65,.013,4.1])
  box(wood,[0,4.21,0],[3.46,.27,.28])
  box(gold,[0,4.038,0],[3.25,.069,.23],gilt)
  const sign = inscription(doorway,'岁岁安和',1.64,.441,0,4.19,-.17)
  sign.rotation.y = Math.PI
  for(const side of sides) {
    const left = side*1.48
    rod(red,[left,.07,0],[left,4.25,0],.146,kit.matte)
    for(const top of [.26,.43,3.73,3.92]) rod(gold,[left,top,0],[left,top+.052,0],.167)
    rod(gold,[side*1.06,3.31,0],[side*1.06,4.064,0],.018)
    oval(0xffd061,[side*1.06,3.22,0],[.24,.328,.24],glow)
    place('plane',0xffbe58,[side*1.06,3.22,0],[1.7,1.7,1],halo,Math.PI)
    rod(red,[side*1.06,2.56,0],[side*1.06,2.921,0],.015,kit.matte)
    for(let step=0;step<16;step++) {
      oval(gold,[side*1.12,.034,step*.61-9.1],[.045,.008,.085],gilt)
    }
  }
  const sunlight = new Three.Sprite(new Three.SpriteMaterial({map:kit.shadow,color:0xffe0a1,
    blending:Three.AdditiveBlending,transparent:true,depthWrite:false}))
  sunlight.position.set(0,1.44,2.52)
  doorway.add(sunlight)
  return (phase,age)=>{
    sunlight.visible = phase==='farewell'
    sunlight.scale.setScalar(5.6+5*smoothstep(age,3.1,5))
    sunlight.material.opacity = .44+.54*smoothstep(age,3.14,5)
  }
}

function goldTrail(scene,kit) {
  const cloud = group(scene,'赐福·金尘')
  const matrix = new Three.Matrix4()
  const dust = new Three.InstancedMesh(new Three.OctahedronGeometry(1),
    new Three.MeshBasicMaterial({color:0xffdd82,transparent:true,depthWrite:false,blending:Three.AdditiveBlending}),56)
  dust.frustumCulled = false
  const gleam = new Three.Sprite(new Three.SpriteMaterial({map:kit.shadow,color:0xffb841,
    blending:Three.AdditiveBlending,transparent:true,depthWrite:false}))
  cloud.add(dust,gleam)
  const point = vec()
  function show(from,to,ratio) {
    if(ratio<=0 || ratio>=1) return
    cloud.visible = true
    const amount = Math.sin(ratio*Math.PI)
    const arc = .33+.057*from.distanceTo(to)
    gleam.position.lerpVectors(from,to,ratio)
    gleam.position.y += arc*amount
    gleam.scale.setScalar(.86+.36*amount)
    gleam.material.opacity = amount
    dust.material.opacity = Math.min(1,amount*3)
    for(let index=0;index<dust.count;index++) {
      const step = Math.max(0,ratio-.37*index/dust.count)
      const wave = Math.sin(Math.PI*step)
      const angle = index*2.4+ratio*12
      const radius = (.07+index*.003)*wave
      const size = (.012+.009*Math.sin(index*9))*wave
      point.lerpVectors(from,to,step)
      point.y += arc*wave+radius*Math.cos(angle)
      point.x += radius*Math.sin(angle)
      point.z += radius*Math.cos(angle*1.64)
      dust.setMatrixAt(index,matrix.makeScale(size,size*1.63,size).setPosition(point))
    }
    dust.instanceMatrix.needsUpdate = true
  }
  cloud.visible = false
  return {show,clear(){cloud.visible=false}}
}

function resonance(scene) {
  const wave = new Three.Mesh(new Three.RingGeometry(.947,1,64),new Three.MeshBasicMaterial({
    color:0xffda7c,transparent:true,depthWrite:false,side:Three.DoubleSide,blending:Three.AdditiveBlending}))
  wave.name = '钟铃余音'
  wave.visible = false
  scene.add(wave)
  return (camera,source,age,span)=>{
    wave.visible = age>=0 && age<1.05
    if(!wave.visible) return
    wave.position.copy(source)
    wave.quaternion.copy(camera.quaternion)
    wave.scale.setScalar(.13+span*age)
    wave.material.opacity = .86*(1-age/1.05)**2
  }
}

function shot(camera,focus,offset,halfHeight,halfWidth) {
  const distance = Math.max(halfHeight,halfWidth/camera.aspect)
  camera.position.copy(offset).setLength(distance*2.14).add(focus)
  camera.fov = 50
  camera.lookAt(focus)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
}

function stageActor(actor,left,depth,heading,top=.022) {
  actor.position.set(left,top,depth)
  actor.rotation.y = heading
}

export function makeClosing(scene,kit,{usher,armPose,bellModel,makeBell,guardian,spirit}) {
  const gong = standingBell(scene,kit)
  const rack = wishRack(scene,kit,bellModel)
  const bag = offeringBag(scene,kit)
  const doorway = gate(scene,kit)
  const trail = goldTrail(scene,kit)
  const wave = resonance(scene)
  const focus = vec(), offset = vec(), start = vec(), end = vec(), palm = vec()
  const giver = guardian.getObjectByName('hand-1')
  const source = spirit.getObjectByName('head')
  let actor,reach,support,bell,time=0,lastChime=Infinity,inFinale=false
  const fixtures = [[gong.root,1.66,3.17],[rack.root,2.09,3.17],[rack.stand,.91,2.01]]
  function clearForeground(camera) {
    if(inFinale) return
    const eye = camera.position
    for(const [root,span,top] of fixtures) {
      const depth = (root.position.z-guardian.position.z)/(eye.z-guardian.position.z)
      root.visible = !(depth>0 && depth<1 && Math.abs(eye.x*depth-root.position.x)<span &&
        lerp(3,eye.y,depth)<top)
    }
    rack.sideBell.visible = rack.stand.visible
  }
  function prepare(player) {
    actor = player
    if(player) {
      reach = armPose(player,1)
      support = armPose(player,-1)
      bell = makeBell(player)
    }
    rack.reset()
    inFinale = false
    gong.root.visible = rack.root.visible = rack.stand.visible = true
    gong.animate('entry',0)
    doorway('entry',0)
    trail.clear()
    wave(null,null,-1,0)
    bag.visible = false
  }
  function animate(clock,phase,age,sinceBell,brightness) {
    time = clock
    lastChime = sinceBell
    inFinale = stages.includes(phase)
    if(actor?.userData.hasBell && phase==='performance' && !bell.userData.held) bell.userData.hold(time)
    rack.animate(phase,age)
    gong.animate(phase,age)
    doorway(phase,age)
    bag.visible = phase==='bag'
    trail.clear()
    wave(null,null,-1,0)
    if(inFinale) {
      gong.root.visible = rack.root.visible = rack.stand.visible = true
      const nod = Math.sin(Math.PI*smoothstep(age,0,1.54))
      const power = Math.max(.47,brightness)
      if(phase==='farewell') {
        const turn = smoothstep(age,.02,.67)
        const walk = Math.max(0,age-.23)
        usher.move(time,-.629,8.67+2.056*Math.min(walk,4.77),2.73*(1-turn),walk>0,0,1,1-turn,power)
      } else if(phase==='bag') {
        usher.move(time,-.568,-1.87,1.18,false,.38*nod,.52,0,power)
        usher.gesture(.15,.99,.383,1-smoothstep(age,.53,1.16))
      } else if(phase==='finish'||phase==='gong'||phase==='echo') {
        usher.move(time,-5.94,-3.96,.97,false,.37*nod,.76,.53,power)
      } else if(phase==='tag'||phase==='takeBell'||phase==='three') {
        usher.move(time,6.464,-4.537,-1.204,false,.21*nod,.82,.36,power)
      } else {
        usher.move(time,1.33,-2.14,-.91,false,.24*nod,.77,.44,power)
      }
    }
    return inFinale
  }
  function rightHand(left,top,depth,weight=1) {
    palm.copy(reach(left,top,depth,weight))
    return actor.localToWorld(palm)
  }
  function ring(camera,age,triple) {
    const beat = triple ? (lastChime<=age+.001?lastChime:2) : age
    const strength = 1-smoothstep(beat,.23,.81)
    const swing = Math.sin(beat*12.7)*strength
    rightHand(.48,1.006+.145*swing,.253+.053*strength)
    bell.userData.hold(time,.64*swing)
    wave(camera,palm,beat,.68)
  }
  function closing(camera,phase,age,player,lamb) {
    if(!stages.includes(phase)) return
    if(player!==actor) prepare(player)
    const drift = smoothstep(age,0,2.16)
    const narrow = 1-smoothstep(camera.aspect,.46,1.16)
    if(phase==='finish'||phase==='gong') {
      stageActor(player,-3.8,-3.56,-2.66)
      stageActor(lamb,-3.031,-3.869,-2.03,.043)
      const strike = phase==='gong'
      const center = strike?1.208:1.651
      shot(camera,focus.set(-4.184,center,-4.17),offset.set(-.58+.195*drift,.18,1),
        strike?1.56:2.27,strike?1.287:1.85)
      if(strike) {
        const lift = 1-smoothstep(age,.56,1.22)
        gong.strike(rightHand(.3,.786+.276*lift,.305),age)
      }
      wave(camera,gong.impact,age-(strike?.12:0),1.352)
    } else if(phase==='echo'||phase==='three') {
      const triple = phase==='three'
      const left = triple?2.89:-3.886
      stageActor(player,left,-3.29,-.247)
      stageActor(lamb,left-.89,-3.466,.386,.043)
      shot(camera,focus.set(left-.098,.969,-3.303),offset.set(.321-.166*drift,.163,1),1.331,1.342)
      ring(camera,age,triple)
    } else if(phase==='bag') {
      bell.visible = false
      stageActor(player,.529,-1.879,-1.18)
      stageActor(lamb,1.389,-2.059,-.712,.043)
      const offer = smoothstep(age,.093,.494)
      const accept = smoothstep(age,0,.342)
      const lower = smoothstep(age,1.35,2.24)
      const height = 1.021-.23*lower
      support(-.145,height,.372-.089*lower,accept)
      rightHand(.126,height,.372-.089*lower,accept)
      usher.host.getObjectByName('hand1').getWorldPosition(start)
      player.getObjectByName('hand-1').getWorldPosition(end).lerp(palm,.5)
      bag.position.lerpVectors(start,end,offer)
      bag.position.y += .089*Math.sin(Math.PI*offer)
      bag.rotation.z = -.19*Math.sin(Math.PI*offer)
      shot(camera,focus.set(0,1.012,-1.716),offset.set(.104-.196*drift,.122,1),
        1.369-.264*drift,1.216)
      trail.show(start,end,offer)
    } else if(phase==='crown'||phase==='halo') {
      const crown = phase==='crown'
      stageActor(player,-.195,-1.773,-.6)
      stageActor(lamb,-1.22,-1.616,.41,.043)
      if(crown) {
        if(guardian.visible) giver.getWorldPosition(start)
        else start.set(0,3.48,-8.2)
        player.getObjectByName('face').getWorldPosition(end)
        end.y += .412
      } else {
        source.getWorldPosition(start)
        lamb.getObjectByName('fleece').getWorldPosition(end)
        end.y += .13
      }
      const arrive = smoothstep(age,.04,1.73)
      focus.copy(end).lerp(start,(1-arrive)*.43)
      focus.y -= crown?.334:.029
      shot(camera,focus,offset.set(crown?-.214:.34,.14,1),
        lerp(3.52,crown?1.143:1.006,arrive),lerp(1.802,1.048,arrive))
      trail.show(start,end,arrive)
    } else if(phase==='tag'||phase==='takeBell') {
      const receiving = phase==='takeBell'
      const move = receiving?smoothstep(age,.583,1.078):0
      const hang = receiving?smoothstep(age,0,.382):0
      stageActor(player,lerp(3.938,2.816,move),-4.038-.296*hang+.314*move,lerp(3.29,3.533,move))
      stageActor(lamb,lerp(4.568,3.853,move),-3.56,-2.43,.043)
      const hand = rightHand(.371,1.078+.11*(hang-move),.335)
      if(receiving) {
        rack.receive(hand,age)
        if(age>=1.23) bell.userData.hold(time)
        else bell.visible = false
      } else rack.present(hand)
      const settle = receiving?smoothstep(age,.49,1.36):0
      focus.set(lerp(4.004,2.695,settle),1.369-.343*settle,-4.436)
      shot(camera,focus,offset.set(-.86-.43*settle,.22,1),2.018-.741*settle,2.001-.863*settle)
      if(receiving) trail.show(rack.current.position,hand,smoothstep(age,.484,1.23))
    } else {
      const walk = clamp(age/5,0,1)
      const depth = 6.784+9.917*walk
      stageActor(player,.068,depth,0)
      stageActor(lamb,.897,depth-.203,0,.043)
      focus.set(.028,1.012+.504*walk,depth+.639)
      shot(camera,focus,offset.set(.122*(1-walk),.371-.164*walk,-1),
        2.215+.351*walk,1.69+.258*narrow)
    }
  }
  prepare(null)
  return {prepare,animate,closing,clearForeground,setTags:rack.setTags}
}
