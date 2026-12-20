import * as T from './three.module.js'
import { makeGuardian, makeGuest } from './characters.js'
import { makeSanctuary } from './sanctuary.js'
import { makeClosing } from './hall-closing.js'
import { cedarTexture, carpetTexture, riverScreen, lanternBanner, washTexture } from './textile.js'

const tau = Math.PI*2
const vec = (...coords) => new T.Vector3(...coords)
const gold = 0xe8b35e, brass = 0x956034, rose = 0x942f1b, wood = 0x613726, ink = 0x194446
const ivory = 0xffeac2
const {lerp,smoothstep,clamp} = T.MathUtils
const reach = .53, heel = .24, tipHeight = .51
export const altar = {z:-2.55,take:Math.PI-.81,place:Math.PI}
const holder = vec(reach*Math.sin(altar.take),.57,altar.z+reach*Math.cos(altar.take))
const burner = vec(0,.626,altar.z-reach)
export const throne = vec(0,3,-8.2)
export const seats = Array.from({length:60},(_,index) => {
  const column = index%5, row = Math.floor(index%30/5)
  const side = index < 30 ? -1 : 1
  return {number:index+1, label:(side<0?'西':'东')+'席 '+String(index%30+1).padStart(2,'0'),
    x:side*(2.32+column*1.88), z:.35+row*1.86-column*.33}
})

function aisle(seat) {
  const span = Math.abs(seat.x)
  const side = Math.sign(seat.x)
  const slope = .33/1.88
  const bend = Math.max(-.5,seat.z+(span-2.32)*slope-.93)
  const turn = bend+.5
  const cross = turn+span
  const end = bend-(span-2.32)*slope
  const length = cross+seat.z-end
  function place(ratio,spot) {
    const step = length*ratio
    if(step<turn) {
      spot.set(0,.022,step-.5)
      return 0
    }
    if(step<cross) {
      const across = step-turn
      spot.set(side*across,.022,bend-Math.max(0,across-2.32)*slope)
      return side*(Math.PI/2+(across>2.32?Math.atan(slope):0))
    }
    spot.set(seat.x,.022+.25*smoothstep(step,cross,length),end+(step-cross))
    return 0
  }
  return {length,place}
}

const down = vec(0,-1,0)
function armPose(actor,side) {
  const waist = actor.getObjectByName('waist')
  const sleeve = actor.getObjectByName('sleeve'+side)
  const cuff = actor.getObjectByName('cuff'+side)
  const hand = actor.getObjectByName('hand'+side)
  const axis = vec(), elbow = vec()
  const upper = .22, lower = .2
  const {width=1,height:stature=1} = actor.userData.dress || {}
  return (left,height,depth,weight=1)=>{
    sleeve.position.set(side*.226*width,.357*stature,0).applyQuaternion(waist.quaternion).add(waist.position)
    hand.position.lerp(axis.set(left,height,depth),weight)
    axis.subVectors(hand.position,sleeve.position)
    const length = clamp(axis.length(),.03,upper+lower-.0001)
    axis.normalize()
    const along = (upper**2-lower**2+length**2)/(2*length)
    elbow.set(side*.82,-1,-.48)
    elbow.addScaledVector(axis,-elbow.dot(axis)).normalize()
    cuff.position.copy(sleeve.position).addScaledVector(axis,along)
      .addScaledVector(elbow,Math.sqrt(Math.max(0,upper**2-along**2)))
    hand.position.copy(sleeve.position).addScaledVector(axis,length)
    sleeve.quaternion.setFromUnitVectors(down,axis.subVectors(cuff.position,sleeve.position).normalize())
    cuff.quaternion.setFromUnitVectors(down,axis.subVectors(hand.position,cuff.position).normalize())
    hand.quaternion.copy(cuff.quaternion)
    return hand.position
  }
}

function bellModel() {
  const bell = new T.Group()
  bell.name = '本命铃'
  const metal = new T.MeshStandardMaterial({color:0xe6a748,metalness:.4,roughness:.42,emissive:0x532c0a})
  const cup = new T.Mesh(new T.CylinderGeometry(.049,.117,.153,15),metal)
  cup.position.y = -.175
  const band = new T.Mesh(new T.CylinderGeometry(.124,.126,.021,18),metal)
  band.position.y = -.252
  const handle = new T.Mesh(new T.CylinderGeometry(.019,.025,.206,10),metal)
  const bead = new T.Mesh(new T.SphereGeometry(.036,10,7),new T.MeshStandardMaterial({color:0xb22e14}))
  bead.position.y = -.285
  const loop = new T.Mesh(new T.TorusGeometry(.045,.011,6,20),metal)
  loop.position.y = .131
  const knot = new T.Mesh(new T.SphereGeometry(.037,10,7),bead.material)
  knot.position.y = .078
  const collar = new T.Mesh(new T.CylinderGeometry(.068,.076,.034,16),
    new T.MeshStandardMaterial({color:0x26897b,roughness:.32}))
  collar.position.y = -.135
  bell.add(cup,band,handle,bead,loop,knot,collar)
  return bell
}

export function makeBell(actor) {
  const existing = actor.children.find(child=>child.name==='本命铃')
  if(existing) return existing
  const bell = bellModel()
  const hand = actor.getObjectByName('hand1')
  const waist = actor.getObjectByName('waist')
  const width = actor.userData.dress?.width || 1
  actor.add(bell)
  const pose = actor.userData.pose
  function place(time,inHand,tilt) {
    bell.userData.held = inHand
    bell.visible = inHand || !!actor.userData.hasBell
    if(!bell.visible) return
    if(inHand) {
      bell.position.copy(hand.position)
      bell.rotation.set(0,0,tilt)
      bell.scale.setScalar(1)
    } else {
      bell.position.set(.19*width,.104,.164).applyQuaternion(waist.quaternion).add(waist.position)
      bell.rotation.set(-.28+.066*Math.sin(time*5.2),.65,.23+.09*Math.cos(time*4))
      bell.scale.setScalar(.83)
    }
  }
  bell.userData.hold = (time,tilt=0)=>place(time,true,tilt)
  actor.userData.pose = (time=0,action,progress)=>{
    pose(time,action,progress)
    const playing = action==='ring' || action==='sitRing' || (action==='dance' && actor.userData.hasBell)
    place(time,playing,.47*Math.sin((progress??0)*18))
  }
  place(0,false,0)
  return bell
}

function makeUsher(scene,shadow) {
  const host = makeGuest('龙','#953c2e')
  host.name = '提灯人'
  host.scale.setScalar(1.06)
  scene.add(host)
  makeBell(host)
  const waist = host.getObjectByName('waist')
  const neck = host.getObjectByName('neck')
  const carry = armPose(host,-1), gesture = armPose(host,1)
  const shade = new T.Mesh(new T.PlaneGeometry(1.6,1.22),new T.MeshBasicMaterial({
    map:shadow,color:0x24160c,transparent:true,opacity:.6,depthWrite:false}))
  shade.rotation.x = -Math.PI/2
  shade.position.y = .014
  const lamp = new T.Group()
  lamp.name = '引路灯'
  host.add(lamp,shade)
  const trim = new T.MeshStandardMaterial({color:gold,metalness:.48,roughness:.38,emissive:0x75350e})
  const paper = new T.MeshBasicMaterial({color:0xffca64})
  function piece(geometry,material,top) {
    const mesh = new T.Mesh(geometry,material)
    mesh.position.y = top
    lamp.add(mesh)
    return mesh
  }
  piece(new T.TorusGeometry(.103,.012,6,24),trim,-.095)
  piece(new T.CylinderGeometry(.165,.165,.34,8),paper,-.369)
  const rim = new T.CylinderGeometry(.177,.177,.035,8)
  for(const height of [-.197,-.541]) piece(rim,trim,height)
  const ribs = new T.InstancedMesh(new T.CylinderGeometry(.009,.009,.34,5),trim,8)
  for(let rib=0;rib<8;rib++) {
    const angle = rib*tau/8
    ribs.setMatrixAt(rib,new T.Matrix4().makeTranslation(.165*Math.sin(angle),-.37,.165*Math.cos(angle)))
  }
  lamp.add(ribs)
  piece(new T.SphereGeometry(.042,10,6),trim,-.584)
  piece(new T.CylinderGeometry(.018,.047,.155,8),new T.MeshStandardMaterial({color:0xb12e1d}),-.67)
  const halo = new T.Sprite(new T.SpriteMaterial({map:shadow,color:0xffa337,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  const light = new T.PointLight(0xffb553,1,2.5)
  halo.position.y = light.position.y = -.37
  lamp.add(halo,light)
  function animate(time,phase,age,progress,seat,sinceBell,level) {
    const side = Math.sign(seat.x)
    const station = seat.x*4.3/(seat.z-throne.z)+side*(1.34-.083*Math.abs(seat.x))
    const facing = Math.atan2(seat.x-station,seat.z+3.42)
    let walking = false, nod = 0, lift = 0, invite = 0
    let left = station, depth = -3.42, heading = facing
    if(phase==='entry') {
      const walk = smoothstep(progress,.1,.9)
      walking = walk>0 && walk<1
      left = -1.42
      depth = lerp(5.48,-3.34,walk)
      heading = lerp(.58,Math.PI,smoothstep(progress,.09,.23))
      heading = lerp(heading,.94,smoothstep(progress,.76,.95))
      nod = Math.sin(Math.PI*smoothstep(progress,0,.17))
      lift = .7+.3*nod
      invite = smoothstep(progress,.8,1)
    } else if(phase==='incense'||phase==='offering'||phase==='bell'||phase==='salute') {
      const aside = phase==='offering'?smoothstep(progress,.04,.36):0
      const retreat = phase==='offering'?smoothstep(progress,.77,1):0
      walking = (aside>0 && aside<1) || (retreat>0 && retreat<1)
      left = lerp(lerp(-1.42,-2.62,aside),-1.24,retreat)
      depth = lerp(lerp(-3.34,-4.16,aside),-1.98,retreat)
      heading = lerp(.94+.18*aside,.7,retreat)
      invite = phase==='incense'?1:1-smoothstep(progress,0,.33)
      lift = .7*(1-retreat)
      if(phase==='offering') nod = Math.sin(Math.PI*smoothstep(progress,.45,.78))
    } else if(phase==='respect'||phase==='bow') {
      left = -1.24
      depth = -1.98
      heading = .7
      if(phase==='bow') nod = Math.sin(Math.PI*progress)**2
      else lift = .62*Math.sin(Math.PI*smoothstep(age,0,1.4))
    } else if(phase==='guide') {
      const walk = progress
      const turn = Math.min(.72,1.92/(1.92+Math.abs(station+1.24)))
      depth = lerp(-1.98,-3.42,smoothstep(walk,.04,turn+.06))
      left = lerp(-1.24,station,smoothstep(walk,turn*.84,.96))
      heading = lerp(.7,Math.PI,smoothstep(walk,0,.12))
      const across = station<-1.24?Math.PI*1.5:Math.PI*.5
      heading = lerp(heading,across,smoothstep(walk,turn*.72,turn+.09))
      heading = lerp(heading,facing+(across>Math.PI?tau:0),smoothstep(walk,.76,1))
      walking = walk>.04 && walk<.96
      lift = smoothstep(walk,0,.12)
    } else if(phase==='settle') {
      invite = Math.sin(Math.PI*progress)
      lift = 1-progress
    } else if(phase==='finish'||phase==='award') {
      nod = Math.sin(Math.PI*smoothstep(age,0,2.4))**2
      lift = smoothstep(age,1.6,2.6)
    }
    const ringing = ['quiet','performance','change','transition','bell','answer'].includes(phase) && sinceBell<1.65
    const flash = Math.max(0,1-sinceBell/1.65)
    move(time,left,depth,heading,walking,nod,lift,invite,level,ringing,sinceBell,flash)
  }
  function move(time,left,depth,heading,walking,nod,lift,invite,level=1,ringing=false,sinceBell=0,flash=0) {
    host.position.set(left,.022,depth)
    host.rotation.y = heading
    host.userData.pose(time,walking?'walk':ringing?'ring':'idle',ringing?sinceBell/1.65:0)
    waist.rotation.x += .32*nod
    neck.rotation.x += .23*nod
    const swing = walking?.07*Math.sin(time*8.8):.018*Math.sin(time*2.4)
    const hand = carry(-.506,.917+.166*lift-.113*nod+.04*flash+swing,.22+.06*nod)
    lamp.position.copy(hand)
    lamp.rotation.set(swing*1.5,.13,.047*Math.sin(time*2.1)+swing)
    if(!ringing && (invite || nod)) gesture(.45-.32*nod,.92-.24*nod,.31,Math.max(invite,nod))
    const warmth = .92+.05*Math.sin(time*6)+flash*.63+lift*.33
    light.intensity = warmth*level
    halo.scale.setScalar(1.42*warmth)
    halo.material.opacity = (.58+.2*flash)*level
  }
  return {animate,move,host,gesture}
}

function makeIncense(scene,shadow) {
  const sticks = new T.Group()
  sticks.name = '线香'
  scene.add(sticks)
  const wood = new T.MeshStandardMaterial({color:0x912e19})
  const stem = new T.CylinderGeometry(.009,.012,tipHeight+heel,7).translate(0,(tipHeight-heel)/2,0)
  const tip = new T.SphereGeometry(.019,8,6).translate(0,tipHeight,0)
  const ember = new T.MeshBasicMaterial({color:0xff652b})
  const stems = new T.InstancedMesh(stem,wood,3)
  const tips = new T.InstancedMesh(tip,ember,3)
  for(let index=0;index<3;index++) {
    const fan = new T.Matrix4().makeRotationZ((1-index)*.055).setPosition((index-1)*.026,0,0)
    stems.setMatrixAt(index,fan)
    tips.setMatrixAt(index,fan)
  }
  const flare = new T.Sprite(new T.SpriteMaterial({map:shadow,color:0xff9e35,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const light = new T.PointLight(0xff9837,0,2)
  flare.position.y = light.position.y = tipHeight
  sticks.add(stems,tips,flare,light)
  const segments = 36
  const vertices = new T.BufferAttribute(new Float32Array((segments+1)*6*3),3)
  const tint = new T.BufferAttribute(new Float32Array(vertices.count*4),4)
  const indices = []
  for(let index=0;index<vertices.count;index++) {
    const rise = Math.floor(index/3)%(segments+1)/segments
    const alpha = index%3===1 ? .56*(1-rise)**1.3 : 0
    tint.setXYZW(index,.78,.92,1,alpha)
    if(rise===1 || index%3===2) continue
    indices.push(index,index+3,index+1,index+1,index+3,index+4)
  }
  const vapor = new T.BufferGeometry()
  vapor.setAttribute('position',vertices)
  vapor.setAttribute('color',tint)
  vapor.setIndex(indices)
  const smoke = new T.Mesh(vapor,new T.MeshBasicMaterial({
    side:T.DoubleSide,transparent:true,vertexColors:true,depthWrite:false}))
  smoke.name = '炉烟'
  smoke.frustumCulled = false
  sticks.add(smoke)
  const palm = vec(), grip = vec()
  const flatPalm = new T.Quaternion().setFromAxisAngle(vec(1,0,0),-Math.PI/2)
  let actor,waist,neck,hands,lit
  function prepare(guest) {
    actor = guest
    if(actor) {
      waist = actor.getObjectByName('waist')
      neck = actor.getObjectByName('neck')
      hands = [-1,1].map(side=>({side,pose:armPose(actor,side),hand:actor.getObjectByName('hand'+side)}))
    }
    lit = Infinity
    animate(0,'entry',0)
  }
  function animate(time,phase,progress,level=1) {
    const age = time-lit
    const burning = age>=0
    const holding = phase==='offering' && actor && progress<.75
    const placed = burning || (phase==='offering' && progress>=.62)
    sticks.position.copy(placed?burner:holder)
    sticks.position.y += heel
    sticks.rotation.set(0,placed?altar.place:altar.take,0,'YXZ')
    if(holding) {
      const lift = smoothstep(progress,.16,.33)*(1-smoothstep(progress,.5,.62))
      const turn = smoothstep(progress,.33,.5)
      const height = lerp(holder.y,burner.y,turn)+heel-actor.position.y+.192*lift
      const grasp = smoothstep(progress,0,.16)*(1-smoothstep(progress,.62,.75))
      waist.position.z += (.092+.035*lift)*grasp
      waist.rotation.x += .16*grasp
      neck.rotation.x -= .36*grasp
      grip.set(0,0,0)
      for(const {side,pose,hand} of hands) {
        pose(side*.06,height,reach-.034,grasp)
        hand.quaternion.slerp(flatPalm,grasp)
        grip.add(palm.set(0,-.034,0).applyQuaternion(hand.quaternion).add(hand.position))
      }
      if(progress>=.16 && !placed) {
        sticks.position.copy(grip.multiplyScalar(.5)).applyQuaternion(actor.quaternion).add(actor.position)
        sticks.rotation.set(.14*lift,actor.rotation.y,0,'YXZ')
      }
    }
    tips.visible = smoke.visible = burning
    flare.visible = burning || phase==='incense' || phase==='offering'
    const flash = burning ? Math.max(0,1-age/1.15)**2 : 0
    const flicker = .5+.5*Math.sin(time*(burning?9:3))
    flare.scale.setScalar((burning?.44:.66)+.12*flicker+flash*1.4)
    flare.material.opacity = burning?.84:.35+.22*flicker
    light.intensity = flare.visible ? (.24+.07*flicker+flash*3.6)*level : 0
    if(!burning) return
    smoke.material.opacity = 1-.57*smoothstep(age,6,15)
    for(let index=0;index<vertices.count;index+=3) {
      const side = index<3*(segments+1)?-1:1
      const along = Math.floor(index/3)%(segments+1)/segments
      const rise = Math.min(1,age/2.1)*along
      const wave = 10*rise-time*1.77+side
      const width = .016+.099*rise
      const left = side*.054+rise*(.21+.17*Math.sin(wave)+.05*Math.sin(wave*2.7))
      const top = tipHeight+rise*(1.77+.16*side)
      const depth = rise*.17*Math.cos(wave)
      vertices.setXYZ(index,left-width,top,depth)
      vertices.setXYZ(index+1,left,top,depth)
      vertices.setXYZ(index+2,left+width,top,depth)
    }
    vertices.needsUpdate = true
  }
  return {prepare,animate,ignite(time){lit=time}}
}

export function makeHall(scene) {
  scene.background = new T.Color(0xffebc9)
  scene.fog = new T.FogExp2(0xffe9cc,.012)
  const sky = new T.HemisphereLight(0xfff6df,0xfcccac,1.85)
  scene.add(sky)
  const sun = new T.DirectionalLight(0xfff1d8,2.03)
  sun.position.set(-7,13,6)
  scene.add(sun)
  const key = new T.PointLight(0xffeac8,35,11)
  key.name = '神龛暖光'
  key.position.set(1,5,-4)
  scene.add(key)
  const matte = new T.MeshStandardMaterial({roughness:.85,side:T.DoubleSide})
  const gilt = new T.MeshStandardMaterial({roughness:.35,metalness:.39,emissive:0x58300e})
  const glow = new T.MeshBasicMaterial({side:T.DoubleSide})
  const shadow = washTexture()
  const usher = makeUsher(scene,shadow)
  const incense = makeIncense(scene,shadow)
  const halo = new T.MeshBasicMaterial({map:shadow,transparent:true,opacity:.7,
    depthWrite:false,blending:T.AdditiveBlending})
  const shade = new T.MeshBasicMaterial({map:shadow,transparent:true,opacity:.64,depthWrite:false})
  const forms = {
    box:new T.BoxGeometry(), beam:new T.CylinderGeometry(1,1,1,12),
    drum:new T.CylinderGeometry(1,1,1,48), ball:new T.SphereGeometry(1,20,12),
    plane:new T.PlaneGeometry(), wire:new T.TorusGeometry(1,.009,6,112)
  }
  const groups = new Map()
  const transform = new T.Object3D()
  function part(shape,color,center,size,spin=0,finish=matte,parent=scene) {
    const name = shape+finish.uuid+parent.uuid
    if(!groups.has(name)) groups.set(name,{form:forms[shape],finish,parent,instances:[]})
    transform.position.copy(center)
    transform.scale.set(...size)
    if(typeof spin==='number') transform.rotation.set(0,spin,0)
    else transform.quaternion.copy(spin)
    transform.updateMatrix()
    groups.get(name).instances.push([transform.matrix.clone(),new T.Color(color)])
  }
  const flat = new T.Quaternion().setFromAxisAngle(vec(1,0,0),-Math.PI/2)
  function beam(start,end,radius,color,finish=matte) {
    const dir = end.clone().sub(start)
    part('beam',color,start.clone().lerp(end,.5),[radius,dir.length(),radius],
      new T.Quaternion().setFromUnitVectors(vec(0,1,0),dir.normalize()),finish)
  }
  function disc(left,top,depth,radius,height,color,finish=matte) {
    part('drum',color,vec(left,top,depth),[radius,height,radius],0,finish)
  }
  function lamp(left,top,depth,scale) {
    const center = vec(left,top,depth)
    part('ball',0xffdb84,center,[.32*scale,.49*scale,.32*scale],0,glow)
    part('plane',0xffb341,center,[2.55*scale,2.55*scale,1],0,halo)
    for(const side of [-1,1]) {
      disc(left,top+side*.46*scale,depth,.22*scale,.075*scale,brass,gilt)
      disc(left,top+side*.41*scale,depth,.239*scale,.035*scale,gold,gilt)
    }
    for(let rib=0;rib<8;rib++) {
      const angle = rib*tau/8
      const offset = (radius,height) => vec(left+radius*scale*Math.sin(angle),top+height*scale,depth+radius*scale*Math.cos(angle))
      for(const side of [-1,1]) beam(offset(.336,0),offset(.215,.42*side),.014*scale,brass,gilt)
    }
    disc(left,top-.82*scale,depth,.036*scale,.55*scale,rose)
  }
  function imagePlane(map,width,height,left,top,depth) {
    const mesh = new T.Mesh(forms.plane,new T.MeshBasicMaterial({map}))
    mesh.position.set(left,top,depth)
    mesh.scale.set(width,height,1)
    scene.add(mesh)
    return mesh
  }
  const floor = new T.Mesh(new T.CircleGeometry(17.5,96),new T.MeshStandardMaterial({map:cedarTexture()}))
  floor.rotation.x = -Math.PI/2
  scene.add(floor)
  const mat = imagePlane(carpetTexture(),3.14,19.6,0,.016,4.1)
  mat.rotation.x = -Math.PI/2
  const table = burner.z-.105
  part('plane',0x321308,vec(0,.026,table),[2.36,1.49,1],flat,shade)
  for(const side of [-1,1]) {
    for(const end of [-1,1]) {
      const left = side*.624, depth = table+end*.252
      disc(left,.234,depth,.061,.43,wood)
      for(const top of [.065,.355]) disc(left,top,depth,.072,.046,brass,gilt)
    }
    part('box',rose,vec(0,.345,table+side*.252),[1.25,.11,.055])
    part('box',gold,vec(0,.32,table+side*.285),[1.25,.017,.015],0,gilt)
  }
  part('box',wood,vec(0,.426,table),[1.52,.085,.788])
  part('box',gold,vec(0,.462,table),[1.54,.019,.8],0,gilt)
  part('box',rose,vec(0,.481,table),[1.52,.025,.784])
  part('box',ink,vec(0,.495,table),[.49,.013,.805])
  part('box',ink,vec(0,.357,table+.399),[.49,.29,.014])
  for(const side of [-1,1]) {
    part('box',gold,vec(side*.22,.357,table+.41),[.014,.29,.012],0,gilt)
    const left = side*.58, depth = table-.19
    disc(left,.526,depth,.13,.065,brass,gilt)
    disc(left,.64,depth,.077,.19,rose)
    part('ball',0xffe789,vec(left,.803,depth),[.031,.079,.031],0,glow)
    part('plane',0xffab42,vec(left,.803,depth),[.59,.59,1],0,halo)
  }
  disc(holder.x,.574,holder.z,.085,.16,ink)
  for(const top of [.513,.653]) disc(holder.x,top,holder.z,.092,.024,gold,gilt)
  disc(holder.x,.666,holder.z,.074,.003,0x281d19)
  disc(0,.531,burner.z,.131,.061,brass,gilt)
  part('ball',ink,vec(0,.604,burner.z),[.193,.096,.167])
  disc(0,.67,burner.z,.174,.046,gold,gilt)
  disc(0,.698,burner.z,.146,.012,0xc3a987)
  for(const side of [-1,1]) part('ball',gold,vec(side*.185,.634,burner.z),[.04,.036,.047],0,gilt)
  const backdrop = new T.Mesh(new T.CylinderGeometry(32,32,17,96,1,true),
    new T.MeshBasicMaterial({map:riverScreen(),side:T.BackSide,color:0xf4e4cf}))
  backdrop.material.map.wrapS = T.RepeatWrapping
  backdrop.material.map.repeat.x = 6
  backdrop.position.y = 5.3
  scene.add(backdrop)
  const polar = (angle,radius,top) => vec(Math.sin(angle)*radius,top,Math.cos(angle)*radius)
  for(let index=0;index<32;index++) {
    const angle = (index+.5)*tau/32
    const next = angle+tau/32
    const span = (height,rad,color,size) => beam(polar(angle,rad,height),polar(next,rad,height),size,color)
    const anchor = polar(angle,16,0)
    if(index%2===0) {
      disc(anchor.x,3.22,anchor.z,.235,6.44,rose)
      for(const top of [.33,.55,4.7,5.74,5.94]) disc(anchor.x,top,anchor.z,.296,.095,gold,gilt)
      disc(anchor.x,.18,anchor.z,.4,.36,ink)
      const hook = polar(angle,13.6,4.05)
      beam(hook,polar(angle,13.6,6.54),.035,wood)
      lamp(hook.x,hook.y,hook.z,1.24)
    }
    if(index!==31) {
      span(.22,16,wood,.1)
      span(1,16,rose,.107)
      span(1.1,16,gold,.032)
      for(let rail=0;rail<8;rail++) {
        const base = polar(angle+rail*tau/256,16,.56)
        disc(base.x,.56,base.z,.04,.85,rose)
      }
    }
    for(const level of [5.6,6.1,6.36]) span(level,16,level===6.1?ink:wood,.157)
    for(let pleat=0;pleat<10;pleat++) {
      const bend = angle+pleat*tau/320
      const dip = Math.sin(Math.PI*pleat/10)
      const place = polar(bend,15.83-.22*dip,5.28-.27*dip)
      part('box',pleat%2 ? 0xd7ab6f : ivory,place,[.39,1.25,.14],bend)
      const trim = place.clone().add(vec(0,-.65,0))
      part('box',gold,trim,[.42,.068,.17],bend,gilt)
    }
    beam(polar(angle,16.4,6.2),polar(angle,2.15,11.52),.09,wood)
    beam(polar(angle,16.4,6.07),polar(angle,2.15,11.39),.023,gold,gilt)
    const panel = new T.Mesh(new T.CylinderGeometry(2.1,17.3,5.7,6,1,true,angle,tau/32+.001),
      new T.MeshBasicMaterial({color:[0xffe9bd,0xf2d29e,0x467774,0xfff0cb][index%4],side:T.DoubleSide}))
    panel.position.y = 9.08
    scene.add(panel)
  }
  disc(0,11.65,0,2.27,.27,brass,gilt)
  disc(0,11.48,0,2.12,.1,0xfff4c9,glow)
  for(let step=0;step<5;step++) {
    const front = -5.15-step*.35
    const width = 12.3-step*.62
    part('box',step%2?0x754133:wood,vec(0,.108+step*.21,front-2.52),[width,.215,5.04])
    part('box',gold,vec(0,.18+step*.21,front),[width,.045,.044],0,gilt)
  }
  imagePlane(riverScreen(),17.7,8.85,0,4.67,-11.45)
  for(const side of [-1,1]) {
    part('box',ink,vec(side*8.92,4.83,-11.48),[.23,9.66,.25])
    part('box',gold,vec(side*8.77,4.68,-11.39),[.064,8.85,.064],0,gilt)
    imagePlane(lanternBanner(side<0?'岁有其序':'心有所安'),1.13,5.4,side*5.25,4.69,-9.2)
    for(const top of [1.93,7.45]) part('box',gold,vec(side*5.25,top,-9.2),[1.36,.115,.13],0,gilt)
    for(let level=0;level<3;level++) {
      const left = side*(3.62+level*1.63)
      const depth = -5.58-level*.46
      const top = 2.04+level*.45
      disc(left,.66,depth,.35,1.25,wood)
      disc(left,top/2+.36,depth,.075,top,brass,gilt)
      for(const height of [1.34,top-.38]) disc(left,height,depth,.24,.086,gold,gilt)
      lamp(left,top+.22,depth,.95)
    }
    for(let set=0;set<4;set++) {
      const left = side*(2.84+set*1.19)
      const top = 5.1 + .67*(set%3)
      beam(vec(left,top,-6.23),vec(left,10,-6.23),.023,wood)
      lamp(left,top,-6.23,.86+set*.06)
    }
    const tray = side<0?-4.41:2.98
    part('box',wood,vec(tray,1.39,-6.48),[1.52,.125,.65])
    part('box',gold,vec(tray,1.46,-6.48),[1.6,.039,.67],0,gilt)
    for(const offset of [-.57,.57]) disc(tray+offset,1.02,-6.48,.085,.74,wood)
    for(let bowl=0;bowl<3;bowl++) {
      const left = tray+(bowl-1)*.46
      disc(left,1.51,-6.48,.172,.064,brass,gilt)
      part('ball',bowl%2?0xc64b26:0xffab36,vec(left,1.659,-6.48),[.14,.135,.14])
    }
  }
  for(const radius of [2.19,2.26,2.5]) part('wire',0xffd182,vec(0,3.94,-9.62),[radius,radius,radius],0,glow)
  part('plane',0xffd35d,vec(0,3.94,-9.54),[7.45,7.45,1],0,halo)
  for(let index=0;index<60;index++) {
    const angle = index*tau/60
    const at = radius=>vec(radius*Math.sin(angle),3.94+radius*Math.cos(angle),-9.57)
    beam(at(2.29),at(index%5===0?2.75:2.44),index%5===0?.032:.013,gold,glow)
  }
  const guardian = makeGuardian()
  guardian.position.set(0,1.26,throne.z)
  scene.add(guardian)
  const kit = {part,matte,gilt,glow,halo,shadow}
  const sanctuary = makeSanctuary(scene,guardian,kit)
  const finale = makeClosing(scene,kit,{usher,armPose,bellModel,makeBell,guardian,spirit:sanctuary.spirit})
  const wings = [-1,1].map(side=>{
    const wing = new T.Group()
    const silk = new T.PlaneGeometry(1,1,80,16)
    const folds = silk.attributes.position
    for(let index=0;index<folds.count;index++) {
      const across = folds.getX(index)+.5
      const along = folds.getY(index)+.5
      const wave = Math.sin(across*tau*8)
      folds.setXYZ(index,across,along+.029*wave*(1-along),wave*.115)
    }
    silk.computeVertexNormals()
    const panel = new T.Mesh(silk,new T.MeshStandardMaterial({color:0x922f22,roughness:.83,side:T.DoubleSide}))
    panel.scale.y = 6.3
    wing.add(panel)
    for(const edge of [.019,.038,.96]) {
      const trim = new T.Mesh(forms.box,new T.MeshStandardMaterial({color:gold,emissive:0x642c0b}))
      trim.position.set(edge,3.15,.126)
      trim.scale.set(.007,6.3,.026)
      wing.add(trim)
    }
    wing.position.set(0,.97,-6.83)
    scene.add(wing)
    return {side,wing}
  })
  const scroll = new T.Group()
  const painting = new T.TextureLoader().load(document.querySelector('#portraitImage')?.src || 'art/44_dingwei_B.jpg')
  painting.colorSpace = T.SRGBColorSpace
  const portrait = imagePlane(painting,3.33,4.75,0,3.49,-8.2)
  const frame = new T.Mesh(forms.box,new T.MeshStandardMaterial({color:gold}))
  frame.position.set(0,3.49,-8.31)
  frame.scale.set(3.5,4.92,.17)
  scroll.add(portrait,frame)
  scene.add(scroll)
  scroll.visible = false
  const listeners = []
  const guests = [3,10,16,24,29,34,37,45,51,58,1,31]
  for(const seat of seats) {
    const {x:left,z:depth,number} = seat
    part('plane',0x270e05,vec(left,.022,depth),[2.4,2.12,1],flat,shade)
    disc(left,.072,depth,.696,.12,ink)
    disc(left,.138,depth,.713,.039,gold,gilt)
    disc(left,.187,depth,.711,.074,0x396863)
    part('ball',0xd5aa6c,vec(left,.222,depth),[.667,.099,.667])
    const rim = new T.Quaternion().setFromAxisAngle(vec(1,0,0),Math.PI/2)
    part('wire',ivory,vec(left,.288,depth),[.48,.48,.48],rim)
    if(guests.includes(number)) {
      const order = guests.indexOf(number)
      const actor = makeGuest('鼠牛虎兔龙蛇马羊猴鸡狗猪'[order],['#bb5936','#518284','#697b96','#bc843d'][order%4])
      actor.position.set(left,.269,depth)
      actor.rotation.y = Math.atan2(-left,-8.2-depth)
      actor.userData.pose(0,'sit',1)
      listeners.push({actor,number})
      makeBell(actor)
      scene.add(actor)
    }
  }
  for(const {form,finish,parent,instances} of groups.values()) {
    const batch = new T.InstancedMesh(form,finish,instances.length)
    instances.forEach(([matrix,tint],index)=>{
      batch.setMatrixAt(index,matrix)
      batch.setColorAt(index,tint)
    })
    parent.add(batch)
  }
  const pathLights = new T.InstancedMesh(new T.SphereGeometry(.06,8,5),new T.MeshBasicMaterial({color:0xffed95}),36)
  const ambientSurfaces = new Map()
  scene.traverse(node=>{
    const material = node.material
    if(material?.isMeshBasicMaterial && material.blending!==T.AdditiveBlending && !ambientSurfaces.has(material)) {
      ambientSurfaces.set(material,material.color.clone())
    }
  })
  const daylight = scene.background.clone()
  const haze = scene.fog.color.clone()
  const keyTint = key.color.clone()
  let level = 1, brightness = 1, bellBoost = 0, grace = 0
  const blessingTint = new T.Color(0xffbd4c)
  const shrineTint = new T.Color(0xffb460)
  function relight() {
    const dark = 1-smoothstep(level,.25,.88)
    key.position.set(1-2*dark,5-.91*dark,-4-1.56*dark)
    key.distance = 11-4.7*dark
    key.intensity = 35-12*dark+bellBoost*level+51*grace
    key.color.copy(keyTint).lerp(shrineTint,dark).lerp(blessingTint,grace)
  }
  function light(value) {
    const next = clamp(value,.06,1)
    if(!Number.isFinite(next) || level===next) return
    level = next
    brightness = level**1.82
    sky.intensity = 1.85*brightness
    sun.intensity = 2.03*brightness
    gilt.emissiveIntensity = brightness
    halo.opacity = .7*brightness
    for(const [material,tint] of ambientSurfaces) material.color.copy(tint).multiplyScalar(brightness)
    scene.background.copy(daylight).multiplyScalar(brightness)
    scene.fog.color.copy(haze).multiplyScalar(brightness)
    relight()
  }
  scene.add(pathLights)
  const marker = new T.Mesh(new T.RingGeometry(.75,.82,64),new T.MeshBasicMaterial({color:0xffeaa2,side:T.DoubleSide}))
  marker.rotation.x = -Math.PI/2
  scene.add(marker)
  const pulse = new T.Mesh(new T.TorusGeometry(1,.019,6,96),new T.MeshBasicMaterial({color:0xffdc83,transparent:true,depthWrite:false}))
  pulse.rotation.x = Math.PI/2
  scene.add(pulse)
  const sparkles = new Float32Array((typeof innerWidth==='number'&&innerWidth<760?136:360)*3)
  const flecks = new T.BufferGeometry()
  flecks.setAttribute('position',new T.BufferAttribute(sparkles,3))
  const stars = new T.Points(flecks,new T.PointsMaterial({color:0xffe99c,size:.093,map:shadow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  stars.frustumCulled = false
  scene.add(stars)
  const wishLight = new T.Group()
  const lantern = new T.Mesh(new T.CylinderGeometry(.154,.125,.33,8),
    new T.MeshBasicMaterial({color:0xffcb6b}))
  wishLight.add(lantern)
  for(const side of [-1,1]) {
    const rim = new T.Mesh(new T.CylinderGeometry(.154,.16,.023,8),
      new T.MeshBasicMaterial({color:0xba5135}))
    rim.position.y = side*.16
    wishLight.add(rim)
  }
  const aura = new T.Sprite(new T.SpriteMaterial({map:shadow,color:0xffac49,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  aura.scale.set(1.8,1.8,1)
  wishLight.add(aura)
  scene.add(wishLight)
  const notes = new T.InstancedMesh(new T.SphereGeometry(.035,6,5),
    new T.MeshBasicMaterial({color:0xffdd88}),120)
  notes.frustumCulled = pathLights.frustumCulled = false
  scene.add(notes)
  const origin = vec()
  const trail = new T.Matrix4()
  let kind, sent = -100
  function offer(time,mode,player) {
    sent = time
    kind = mode
    origin.copy(player)
  }
  function lightPath(time) {
    const age = time-sent
    const duration = kind==='ring'?3.2:5.2
    const warm = kind==='wish'
    wishLight.visible = warm && age<duration
    notes.visible = age<duration+.6
    if(!notes.visible) return
    const amount = Math.min(1,age/duration)
    const sign = origin.x<0 ? 1:-1
    const side = origin.x+sign*.82
    const forward = origin.z-.41
    const end = sign*2.34
    const bend = Math.sin(Math.PI*amount)
    const top = warm ? 1.16+amount*5.86 : .44+4.37*amount**2
    wishLight.position.set(T.MathUtils.lerp(side,end,amount)+sign*bend*.91,top,T.MathUtils.lerp(forward,-8.8,amount))
    wishLight.rotation.z = .09*Math.sin(time*2.4)
    wishLight.scale.setScalar(Math.min(1,age*4,(1-amount)*6))
    notes.material.color.set(kind==='release'?0xb9fff6:0xffdd88)
    for(let index=0;index<notes.count;index++) {
      const along = T.MathUtils.clamp((age-(index%30)*.02)/duration,0,1)
      const wave = Math.sin(along*Math.PI)
      const sway = Math.sin(index*3.34+age*4)
      const left = T.MathUtils.lerp(side,end,along)+sign*wave*.91
      const depth = T.MathUtils.lerp(forward,-8.8,along)
      const rise = warm ? 1.16+along*5.86 : .44+4.37*along**2
      const size = wave*(.67+.46*sway)
      trail.makeScale(size,size,size)
      trail.setPosition(left+wave*sway*(kind==='ring'?3:.56),rise+.28*wave*Math.cos(index*15+time*3),depth)
      notes.setMatrixAt(index,trail)
    }
    notes.instanceMatrix.needsUpdate = true
  }
  let selected = seats[0], route = aisle(selected), response = -10, season = 0
  function prepare(seat,classic,actor) {
    selected = seat
    route = aisle(seat)
    incense.prepare(actor)
    sanctuary.prepare(classic)
    finale.prepare(actor)
    scroll.visible = classic
    guardian.visible = !classic
    for(const {actor,number} of listeners) actor.visible = number!==seat.number
    season = 0
    keyTint.set(0xffeac8)
    daylight.set(0xffebc9)
    bellBoost = grace = 0
    light(1)
    scene.background.copy(daylight)
    relight()
    response = -10
    sent = -100
    stars.material.color.set(0xffe99c)
    return route
  }
  const waypoint = vec()
  function animate(time,phase,player,travel,ringing,phaseAge=0) {
    lightPath(time)
    incense.animate(time,phase,travel,brightness)
    const closing = finale.animate(time,phase,phaseAge,time-response,brightness)
    if(!closing) usher.animate(time,phase,phaseAge,travel,selected,time-response,brightness)
    grace = sanctuary.animate(time,phase,travel)
    const reveal = phase==='entry' ? T.MathUtils.smoothstep(travel,.07,.9) : 1
    for(const {side,wing} of wings) {
      wing.visible = guardian.visible
      wing.position.x = side*(5.74*reveal-.018)
      wing.scale.x = side*(6.61-5.74*reveal)
    }
    const welcome = ['entry','bow','answer','award','crown'].includes(phase)
    guardian.userData.pose(time,welcome?'welcome':'idle',phase==='crown'?clamp(phaseAge/2,0,1):travel)
    pathLights.visible = marker.visible = phase==='guide'
    if(pathLights.visible) {
      marker.position.set(selected.x,.237,selected.z)
      marker.scale.setScalar(1.1+.068*Math.sin(time*5))
      for(let index=0;index<pathLights.count;index++) {
        const ratio = (index+time*5)%pathLights.count/pathLights.count
        const size = (.8+.41*Math.sin(index*.73-time*4))*smoothstep(ratio,0,.11)
        route.place(lerp(travel,1,ratio),waypoint)
        waypoint.y = .35+.11*Math.sin(ratio*Math.PI)
        pathLights.setMatrixAt(index,trail.makeScale(size,size,size).setPosition(waypoint))
      }
      pathLights.instanceMatrix.needsUpdate = true
    }
    const age = time-response
    pulse.visible = !closing && age<2.25
    if(pulse.visible) {
      pulse.position.set(player.x,.386,player.z)
      pulse.scale.setScalar(.56+age*3.5)
      pulse.material.opacity = Math.max(0,1-age/2.25)
    }
    bellBoost = Math.max(0,2.25-age)*16
    relight()
    stars.material.color.copy(season?keyTint:stardust).lerp(blessingTint,grace)
    stars.material.size = .093+.105*grace
    stars.material.opacity = Math.max(level,grace)
    for(let index=0;index<sparkles.length/3;index++) {
      const along = (index*.618034+time*.042)%1
      const angle = index*34.17+time*.6
      sparkles[index*3] = (along-.5)*26
      sparkles[index*3+1] = 4.1+.92*Math.sin(along*11+time*.31)+Math.cos(angle)*.64
      sparkles[index*3+2] = -9.35+.34*Math.sin(angle)
    }
    flecks.attributes.position.needsUpdate = true
    const praying = ['intention','answer','award','quiet','transition','performance','change'].includes(phase)
    for(const {actor,number} of listeners) {
      actor.visible = number!==selected.number && !(phase==='guide' && actor.position.distanceToSquared(player)<1.9)
      const bow = phase==='bow' || (praying && !ringing)
      const kneel = phase==='bow'?.331+.338*travel:.5+.168*Math.sin(time*.93+number*.68)
      actor.userData.expression(bow?'pray':'peace')
      actor.userData.pose(time,bow?'bow':ringing?'sitRing':'sit',bow?kneel:ringing?travel:1)
    }
  }
  const stardust = new T.Color(0xffe99c)
  function setSeason(index) {
    if(season===index+1) return
    season = index+1
    keyTint.set([0xffc6b9,0xadffe8,0xffb04f,0xb6dfff][index])
    stars.material.color.copy(keyTint)
    daylight.copy(keyTint)
    scene.background.copy(daylight).multiplyScalar(brightness)
    relight()
  }
  const line = vec(), lateral = vec()
  function clearForeground(camera,player) {
    finale.clearForeground(camera)
    const length = line.subVectors(player,camera.position).setY(0).length()
    line.normalize()
    for(const {actor} of listeners) {
      if(!actor.visible) continue
      lateral.subVectors(actor.position,camera.position).setY(0)
      const depth = lateral.dot(line)
      if(depth>0 && depth<length && lateral.addScaledVector(line,-depth).length()<.88) actor.visible = false
    }
  }
  return {prepare,animate,setSeason,offer,clearForeground,ignite:incense.ignite,chime(time){response=time},
    attune:sanctuary.attune,light,bless:sanctuary.bless,seal:sanctuary.seal,
    closing:finale.closing,setTags:finale.setTags}
}
