import * as T from './three.module.js'
import { marketGate,pond,wishTree } from './layout.js'
import { visitorModel } from './outdoor.js'
import { paint } from './textile.js'

function pondTurtle(scene, sphere) {
  const turtle = new T.InstancedMesh(sphere, new T.MeshStandardMaterial({roughness:.57}), 17)
  turtle.name = '放生池 · 游龟'
  turtle.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const part = new T.Object3D()
  let count = 0
  function shell(color, left, level, depth, width, height, length) {
    part.position.set(left, level, depth)
    part.scale.set(width, height, length)
    part.updateMatrix()
    turtle.setColorAt(count, new T.Color(color))
    turtle.setMatrixAt(count++, part.matrix)
  }
  shell(0xeac774, 0, 0, 0, .312, .073, .39)
  shell(0x214942, 0, .035, 0, .301, .14, .378)
  shell(0x66a075, 0, .16, 0, .117, .035, .148)
  for (let index = 0; index < 6; index++) {
    const angle = index * Math.PI / 3
    shell(index % 2 ? 0x458269 : 0x579567, .186*Math.sin(angle), .116, .23*Math.cos(angle), .083, .037, .103)
  }
  shell(0x719a5e, 0, .063, .413, .125, .111, .162)
  shell(0x4f8156, 0, 0, -.392, .037, .036, .118)
  for (const side of [-1,1]) shell(0x15242c, .081*side, .139, .474, .024, .026, .027)
  const flippers = count
  for (let index = 0; index < 4; index++) shell(0x75a368, 0, 0, 0, .068, .043, .159)
  turtle.boundingSphere = new T.Sphere(new T.Vector3(), .72)
  scene.add(turtle)
  const wake = new T.Mesh(new T.RingGeometry(.96, 1, 32),
    new T.MeshBasicMaterial({color:0xffebac,transparent:true,depthWrite:false}))
  wake.rotation.x = -Math.PI/2
  scene.add(wake)
  function glide(time, point) {
    const angle = time*.31 + .12*Math.sin(time*1.55)
    point.set(pond.x + 1.57*Math.sin(angle), -.17, pond.z - 2.46 + .31*Math.cos(angle))
    return angle
  }
  return (time, age) => {
    const angle = glide(time, turtle.position)
    const dive = T.MathUtils.smoothstep(age, 0, .5) - T.MathUtils.smoothstep(age, 1.9, 3.4)
    turtle.position.y += .016*Math.cos(time*3.1) - .29*dive
    turtle.rotation.set(.052*Math.sin(time*3.1), Math.atan2(1.57*Math.cos(angle), -.31*Math.sin(angle)), .045*Math.cos(time*1.55), 'YXZ')
    for (let index = 0; index < 4; index++) {
      const side = index % 2 ? 1 : -1
      const front = index < 2 ? 1 : -1
      const stroke = side*front*Math.sin(time*3.1)
      part.position.set(side*(.284+.035*stroke), -.014, front*.196 + stroke*.057)
      part.rotation.y = side*(front*.95 + .57*stroke)
      part.updateMatrix()
      turtle.setMatrixAt(flippers + index, part.matrix)
    }
    turtle.instanceMatrix.needsUpdate = true
    const phase = time % 2 / 2
    glide(time - phase*2, wake.position)
    wake.scale.setScalar(.3 + .51*phase)
    wake.material.opacity = .38*(1 - dive)*Math.sin(phase*Math.PI)
  }
}

export function waters(scene) {
  const fish=[],lanterns=[],ripples=[]
  let pavilion=false
  const sphere=new T.SphereGeometry(1,12,8)
  const swim = pondTurtle(scene, sphere)
  function shape(parent,geometry,color,left,level,depth,width,height,length,light=false){
    const finish=light?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,side:T.DoubleSide})
    const mesh=new T.Mesh(geometry,finish)
    mesh.position.set(left,level,depth)
    mesh.scale.set(width,height,length)
    parent.add(mesh)
    return mesh
  }
  const fold=new T.OctahedronGeometry()
  const paper=new T.BoxGeometry()
  const disk=new T.CylinderGeometry(1,1,1,18)
  for(let index=0;index<7;index++){
    const koi=new T.Group()
    scene.add(koi)
    const color=[0xeb6134,0xffb341,0xffedd5][index%3]
    shape(koi,fold,color,0,0,0,.135,.087,.36,true)
    shape(koi,fold,0xfff0b2,0,.034,.04,.124,.067,.113,true)
    for(const side of [-1,1]){
      shape(koi,fold,color,.068*side,.003,-.33,.085,.039,.15,true).rotation.y=-side*.65
      shape(koi,sphere,0x362821,.06*side,.046,.179,.021,.021,.021)
    }
    fish.push(koi)
    const ripple=shape(scene,new T.RingGeometry(.96,1,48),0xffefc3,0,-.173,0,1,1,1,true)
    ripple.rotation.x=-Math.PI/2
    ripple.material.transparent=true
    ripple.material.depthWrite=false
    ripples.push(ripple)
  }
  for(let index=0;index<14;index++){
    const left=pond.x-2.43+(index%4)*.37+.35*Math.sin(index)
    const depth=pond.z-5.36+Math.cos(index*.91)*1.94
    shape(scene,disk,0x438468,left,-.177,depth,.27,.028,.23)
    if(index%3)continue
    for(let petal=0;petal<7;petal++){
      const angle=petal*Math.PI*2/7
      shape(scene,fold,0xf3b2ae,left+.1*Math.sin(angle),-.071,depth+.1*Math.cos(angle),.081,.121,.081).rotation.z=.54*Math.cos(angle)
    }
    shape(scene,sphere,0xffd86a,left,.016,depth,.071,.043,.071,true)
  }
  for(const side of [-1,1]){
    const left=pond.x+side*1.81
    shape(scene,disk,0x884029,left,.48,pond.z-.54,.071,1.1,.071)
    shape(scene,disk,0x5b4133,left,1.03,pond.z-.54,.21,.08,.21)
    shape(scene,sphere,0xffdb91,left,1.23,pond.z-.54,.19,.225,.19,true)
    shape(scene,disk,0x754533,left,1.45,pond.z-.54,.189,.07,.189)
  }
  for(let index=0;index<6;index++){
    const lamp=new T.Group()
    scene.add(lamp)
    lamp.position.set(wishTree.x-.12+1.29*Math.cos(index*.87),1.3,wishTree.z+.15+1.31*Math.sin(index*.87))
    shape(lamp,sphere,0xff9437,0,0,0,.196,.254,.196,true)
    for(const side of [-1,1])shape(lamp,disk,0x823a1f,0,.235*side,0,.128,.052,.128)
    shape(lamp,paper,0xc7361d,0,-.423,0,.075,.368,.035)
    lanterns.push(lamp)
  }
  const signs=[['放生池',pond.x+2.68,pond.z-.65,.13],['祈愿林',wishTree.x+2.62,wishTree.z+.87,.62],['烟火市集',marketGate+2.57,1.51,Math.PI/2]]
  for(const [word,left,depth,yaw] of signs) {
    const fair=word==='烟火市集'
    const board=new T.Group()
    const level=fair?4.59:1.1
    board.position.set(left,level,depth)
    board.rotation.y=yaw
    scene.add(board)
    if(!fair)shape(board,disk,0x713725,0,-.56,-.065,.054,1.11,.054)
    const width=fair?3.61:1.27
    const sign=shape(board,new T.PlaneGeometry(width,width*.32),0xffffff,0,0,0,1,1,1,true)
    sign.material.map=paint(512,164,brush=>{
      brush.fillStyle='#1e3649'
      brush.fillRect(0,0,512,164)
      for(const left of [18,466]){
        brush.fillStyle='#218b73'
        brush.fillRect(left,20,28,124)
        brush.fillStyle='#cb4427'
        brush.fillRect(left,60,28,44)
      }
      brush.strokeStyle='#d2ae72'
      brush.lineWidth=5
      brush.strokeRect(8,8,496,148)
      brush.textAlign='center'
      brush.fillStyle='#ffe3a6'
      brush.font='bold 92px "Kaiti SC","Songti SC",serif'
      brush.fillText(word,256,111)
    })
  }
  const hawkers=['兔','羊','牛'].map((animal,index)=>{
    const vendor=visitorModel(animal,['#b34028','#38685a','#9c632b'][index],index+9)
    vendor.rotation.y=Math.PI/2
    vendor.position.set(marketGate+.6,.57,1.51+(index-1)*3.9)
    vendor.scale.setScalar(1.16)
    scene.add(vendor)
    return vendor
  })
  let released=-100,lit=-100
  function animate(time,written) {
    const age=time-released
    swim(time,age)
    hawkers.forEach((merchant,index)=>{
      const phase=(time+9-index*1.05)%9
      const call=phase<2.28
      const show=phase>4 && phase<5.62
      merchant.rotation.y=Math.PI/2+(index-1)*.64*Math.sin(Math.PI*Math.min(1,phase/2.8))
      merchant.userData.pose(time+index,call?'wave':show?'ring':'idle',show?(phase-4)/1.62:phase/2.28)
    })
    fish.forEach((koi,index)=>{
      const angle=index*1.84+time*.69
      const glide=age<8?T.MathUtils.smoothstep(age-index*.12,0,4.48):1
      const depth=pond.z-4.72+1.41*Math.cos(angle)
      const left=pond.x+.12+Math.sin(angle)*.86
      koi.position.set(T.MathUtils.lerp(pond.x-.02,left,glide),-.126+.022*Math.sin(time*3+index),T.MathUtils.lerp(pond.z-2.12,depth,glide))
      if(pavilion&&age<8){
        const open=T.MathUtils.smoothstep(age,1,7.6)
        koi.position.x+=5.42*(1-open)
        koi.position.z-=5.05*(1-open)
      }
      koi.rotation.y=T.MathUtils.lerp(Math.PI,angle+Math.PI/2,glide)+.13*Math.sin(time*8+index)
      const ripple=ripples[index]
      const phase=age*.55-index*.35
      ripple.visible=phase>=0 && phase<1
      ripple.scale.setScalar(.1+1.44*Math.max(0,phase))
      ripple.material.opacity=Math.max(0,1-phase)
      ripple.position.x=pond.x+.03+(pavilion?5.42:0)
      ripple.position.z=pond.z-2.25-.16*index-(pavilion?5.05:0)
    })
    lanterns.forEach((lamp,index)=>{
      lamp.visible=!!written
      lamp.position.y=1.13+T.MathUtils.smoothstep(time-lit-index*.18,0,2.6)*(1.32+index*.26)+.12*Math.sin(index+time)
    })
  }
  return {animate,release(time,near=false){released=time;pavilion=near},illuminate(time,tint=0xff9437){
    lit=time
    lanterns.forEach((lamp,index)=>{
      lamp.children[0].material.color.set(index%2?tint:0xffae52).lerp(new T.Color(0xffe4a5),.19)
    })
  }}
}
