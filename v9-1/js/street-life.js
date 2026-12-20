import * as T from './three.module.js'
import { drum } from './layout.js'

const {PI,sin,cos,hypot,atan2} = Math
const turn = 2*PI
const lacquer=0xb83323, honey=0xf7bc53, ivory=0xffe5b6, teal=0x248c80, wood=0x6f3722
const colors=['#c04b30','#366c74','#ba7634','#86598a','#288c72','#cb6542','#456494','#b44954']

export function streetLife(scene,theme,shops,builders,penumbra) {
  const {actor,vec,post,box,block,piece,line,spot,spots,plaque,wash,lantern,sellers} = builders
  const crowd=[], props=[], wheels=[]
  const sphere=new T.SphereGeometry(1,12,8)
  const stick=new T.CylinderGeometry(1,1,1,8)
  const shadow=new T.PlaneGeometry(1.5,1)
  const shade=new T.MeshBasicMaterial({color:0x321c13,map:penumbra,transparent:true,opacity:.55,depthWrite:false})
  const palette=new Map()
  function shape(parent,form,color,point,width,height,length){
    if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({
      color,side:T.DoubleSide,emissive:color,emissiveIntensity:color===honey?.42:.1
    }))
    const mesh=new T.Mesh(form,palette.get(color))
    mesh.scale.set(width,height,length)
    mesh.position.copy(point)
    parent.add(mesh)
    return mesh
  }
  function pinwheel(parent,left,level,depth,size) {
    const pivot=new T.Group()
    pivot.position.set(left,level,depth)
    pivot.scale.setScalar(size)
    parent.add(pivot)
    const paper=new T.BufferGeometry()
    paper.setAttribute('position',new T.Float32BufferAttribute([0,0,0, .52,.97,.02, -.33,.8,.22, -.23,.31,.32],3))
    paper.setIndex([0,1,3,1,2,3])
    paper.computeVertexNormals()
    for(const [index,tint] of [lacquer,honey,teal,ivory].entries()){
      shape(pivot,paper,tint,vec(0,0,0),1,1,1).rotation.z=index*PI/2
    }
    shape(pivot,sphere,honey,vec(0,0,.12),.17,.17,.17)
    wheels.push(pivot)
  }
  function carry(guest,kind){
    const prop=new T.Group()
    guest.add(prop)
    const hand=guest.getObjectByName('hand-1')
    props.push({prop,hand,kind})
    if(kind==='lamp'){
      shape(prop,stick,wood,vec(-.23,0,.06),.018,.56,.018).rotation.z=PI/2
      shape(prop,stick,honey,vec(-.44,-.09,.06),.009,.18,.009)
      shape(prop,sphere,theme===3?honey:0xff5224,vec(-.44,-.3,.06),.15,.185,.15)
      for(const side of [-1,1])shape(prop,stick,honey,vec(-.44,-.3+side*.155,.06),.11,.035,.11)
      shape(prop,stick,lacquer,vec(-.44,-.53,.06),.021,.128,.021)
    }else{
      shape(prop,stick,wood,vec(-.21,.42,0),.018,1.15,.018).rotation.z=.46
      pinwheel(prop,-.47,.89,.04,.277)
    }
  }
  function guest(animal,left,depth,yaw,size,role,prop) {
    const index=crowd.length
    const model=actor(animal,colors[index%colors.length],left,.052,depth,yaw,size,index)
    const base=new T.Mesh(shadow,shade)
    base.rotation.x=-PI/2
    model.add(base)
    if(prop)carry(model,prop)
    crowd.push({index,model,left,depth,yaw,role})
    return model
  }
  for(const shop of shops){
    const {index,side,x,z,yaw}=shop
    const across=side*(index%3===0?-1.19:1.25)
    const left=x+across*cos(yaw)+2.93*sin(yaw)
    const depth=z-across*sin(yaw)+2.93*cos(yaw)
    guest('鼠狗鸡马牛猴羊龙'[index],left,depth,yaw+PI,.81+.05*(index%3),'shopper',index===6?'lamp':null)
  }
  for(const side of [-1,1]){
    for(let row=0;row<3;row++){
      const center=10.96-row*11.8
      const lane=side*(row===1?2.12:2.68)
      const index=(side===1?3:0)+row
      guest('兔蛇猪虎鸡狗'[index],lane,center,0,[.93,.87,.84,1,.75,.95][index],row===0?'parent':'walker',index%2?'lamp':'wheel')
      if(row===0)guest(side===1?'鼠':'虎',side*1.64,center,0,.66,'child',side===1?'wheel':'lamp')
    }
  }
  const {x,z}=drum
  box('silk',0x87291c,x-.11,.049,z,3.04,.02,3.88)
  for(const side of [-1,1]){
    box('gold',honey,x-.11,.062,z+side*1.8,2.79,.012,.043)
    box('gold',honey,x-.11+side*1.36,.062,z,.044,.012,3.6)
    post('wood',wood,x-1.92,1.99,z+side*1.56,.065,4)
    lantern(x-1.92,3.29,z+side*1.56,.87,.32,true)
  }
  box('wood',wood,x-1.92,4,z,.16,.16,3.66)
  plaque('山响小戏',2.36,.6,lacquer,x-1.81,3.86,z,PI/2)
  for(const [level,radius,height,tint] of [
    [.22,.45,.32,wood],[.43,.51,.1,honey],[.777,.58,.66,lacquer],[1.13,.58,.08,wood],[1.18,.54,.04,ivory]
  ])post('wood',tint,x,level,z,radius,height,'round')
  for(let stud=0;stud<18;stud++){
    const angle=turn*stud/18
    for(const level of [.55,1.028])piece('bead','gold',honey,vec(x+.575*cos(angle),level,z+.575*sin(angle)),vec(.042,.042,.042))
  }
  wash(x,z,2.5,2)
  block(x,z,.64)
  block(x-.22,z+1.2,.58)
  block(x-.22,z-1.2,.58)
  spot('drum','山响小戏',x+2.38,z+.79,2.13)
  Object.assign(spots.at(-1),{yaw:PI/2+.08})
  const drummer=guest('龙',x-.76,z,PI/2,1.09,'drummer')
  const mallet=new T.Group()
  drummer.add(mallet)
  shape(mallet,stick,wood,vec(0,0,.29),.022,.64,.022).rotation.x=PI/2
  shape(mallet,sphere,honey,vec(0,0,.613),.085,.085,.085)
  const wrist=drummer.getObjectByName('hand1')
  guest('兔',x-.22,z+1.2,1.92,.92,'dance')
  guest('羊',x-.22,z-1.2,1.17,.92,'dance')
  guest('猴',-3.83,z-2.05,-.9,.82,'watch')
  guest('牛',-4.53,z+2.35,-2.27,.74,'watch')
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),36)
  const flake=new T.Object3D()
  for(let index=0;index<sparks.count;index++)sparks.setColorAt(index,new T.Color([honey,ivory,lacquer,teal][index%4]))
  sparks.frustumCulled=false
  scene.add(sparks)
  const ribbons=(time,age)=>{
    sparks.visible=age>=0 && age<3.48
    if(!sparks.visible)return
    for(let index=0;index<sparks.count;index++){
      const phase=(age-.055*(index%9))/3
      const angle=index*2.4
      const reach=(1.22+index%4*.51)*phase
      flake.position.set(x+.35+reach*cos(angle),1.3+phase*(11+index%3-14*phase),z+reach*sin(angle))
      flake.rotation.set(angle+time*4,phase*13,angle+time*7)
      const size=phase>0&&phase<1?.07*sin(PI*phase):0
      flake.scale.set(size,size*2,size*.32)
      flake.updateMatrix()
      sparks.setMatrixAt(index,flake.matrix)
    }
    sparks.instanceMatrix.needsUpdate=true
  }
  const stand=6.94
  post('wood',wood,stand,.45,z,.57,.89,'round')
  post('gold',honey,stand,.82,z,.59,.09,'round')
  block(stand,z,.73)
  for(let index=-3;index<=3;index++){
    const front=index%2===0
    const top=vec(stand-(front?.49:0),front?1.69+.08*index:2.62-.055*index*index,z+.43*index)
    line('wood',wood,[vec(stand,.77,z),top],.022)
    pinwheel(scene,top.x,top.y,top.z,front?.31:.41)
    wheels.at(-1).rotation.order='YXZ'
    wheels.at(-1).rotation.y=-1.24
  }
  guest('马',5.28,z+.85,2.1,.91,'watchWheel')
  guest('鼠',5.1,z-.73,1.15,.7,'watchWheel','wheel')
  const beatLength=theme===1?.44:.54
  const ease=T.MathUtils.smoothstep
  function sell(vendor,shop,shopper,visitor,time,phase){
    const close=visitor && hypot(visitor.x-vendor.position.x,visitor.z-vendor.position.z)<3.8
    const target=close?visitor:shopper.position
    const bearing=atan2(target.x-vendor.position.x,target.z-vendor.position.z)
    const offset=bearing-shop.yaw
    const attention=close?1:1-ease(phase,6.3,9)+ease(phase,9,11)
    vendor.rotation.y=shop.yaw+attention*T.MathUtils.clamp(atan2(sin(offset),cos(offset)),-.57,.57)
    const call=(close?phase%4.2:phase)/2.05
    const offer=(phase-4.04)/1.57
    const show=!close && offer>0 && offer<1
    vendor.userData.expression?.(call<1?'joy':'idle')
    vendor.userData.pose(time+shop.index,show?'ring':call<1?'wave':'idle',show?offer:Math.min(1,call))
  }
  let lastBeat=-1
  return (time,visitor,customer,activity={})=>{
    const age=time-(activity.strike??-100)
    const playing=age<3.65
    const beat=Math.floor(time/beatLength)
    const rhythm=time/beatLength-beat
    const distance=visitor?hypot(visitor.x-x,visitor.z-z):Infinity
    if(lastBeat!==beat && !customer && distance<17 && !playing && [0,2,3,6].includes(beat%16)){
      activity.play?.((1-distance/17)*.043,beat%16===0)
    }
    lastBeat=beat
    ribbons(time,age)
    wheels.forEach((wheel,index)=>wheel.rotation.z=time*(1.87+index*.183)+.76*sin(time*2+index))
    for(const {model,index,left,depth,yaw,role} of crowd){
      const phase=time+1.82*index
      let action='idle', progress=.5, heading=yaw
      if(role==='walker'||role==='child'||role==='parent'){
        const child=role==='child'
        const cycle=time*.318+depth*.274+Math.sign(left)*1.33
        const pace=cos(cycle)
        model.position.z=depth+(child?4.53:4.26)*sin(cycle)+(child?.48:0)
        model.position.x=left+.16*cos(cycle*2)
        const family=role!=='walker'
        const greeting=family && sin(cycle)>.89
        heading=atan2((family && !child?-.22:.22)*Math.sign(left),pace)
        if(greeting){
          const pause=1-ease(Math.abs(pace),.17,.45)
          heading=T.MathUtils.lerp(heading,Math.sign(heading)*PI/2,pause)
          progress=(.33-pace-(child?.19:0))/.47
          if(progress>0 && progress<1)action='wave'
        }else if(Math.abs(pace)>.2)action='walk'
        else if(child)action='wave'
      }else if(role==='shopper'){
        const exchange=(time+index*1.74)%11
        const approach=ease(exchange,2.94,4.08)-ease(exchange,6.62,7.86)
        model.position.x=left+.51*approach*sin(yaw)
        model.position.z=depth+.51*approach*cos(yaw)
        const vendor=sellers?.[index]
        const counter=vendor?.position??shops[index]
        const bearing=atan2(counter.x-model.position.x,counter.z-model.position.z)
        const browse=ease(exchange,6.6,8.37)-ease(exchange,9.4,11)
        heading=bearing+shops[index].side*.86*browse
        if(vendor)sell(vendor,shops[index],model,visitor,time,exchange)
        if(exchange>1.04 && exchange<2.94){
          action='wave'
          progress=(exchange-1.04)/1.9
        }else if(approach>0 && approach<1)action='walk'
        else if(exchange>5.01 && exchange<6.62){
          action='ring'
          progress=(exchange-5.01)/1.61
        }
      }else if(role==='drummer'){
        action='ring'
        progress=playing?(age/.42)%1:rhythm
      }else if(role==='dance'||role==='watch'&&playing){
        action='dance'
        heading+=.28*sin(time*3+index)
      }else if(role==='watchWheel'){
        const child=depth<z
        const pause=time%9
        const look=ease(pause,1,2)-ease(pause,4.34,5.4)
        heading=T.MathUtils.lerp(yaw,child?.11:PI+.11,look)
        progress=(pause-(child?1.62:2.62))/1.84
        if(progress>0 && progress<1)action='wave'
      }else if(phase%7<2.4){
        action='wave'
        progress=(phase%7)/2.4
      }
      const gap=visitor?hypot(visitor.x-model.position.x,visitor.z-model.position.z):Infinity
      if(activity.gesture==='wave' && gap<5.6 && !['drummer','dance'].includes(role)){
        action='wave'
        progress=activity.progress
        heading=atan2(visitor.x-model.position.x,visitor.z-model.position.z)
      }else if(activity.gesture==='dance'&&gap<6.2 && role!=='drummer'){
        action='dance'
        progress=activity.progress
      }
      const inShot=activity.show && Math.abs(model.position.z-z)<3.1 && role==='walker'
      model.visible=!inShot && gap>.88 && !(customer && Math.abs(model.position.z-customer.z)<4.35 && model.position.x*customer.x>0)
      if(!model.visible)continue
      model.rotation.y=heading
      model.userData.expression?.(action==='wave'?'joy':action==='dance'?'festival':'idle')
      model.userData.pose(action==='dance'?time+index*.084:phase,action,progress)
    }
    mallet.position.copy(wrist.position)
    mallet.rotation.x=atan2(wrist.position.y-1.09,.6)
    for(const {prop,hand,kind} of props){
      prop.position.copy(hand.position)
      prop.rotation.z=(kind==='lamp'?.12:.055)*sin(4*time+hand.position.z)
    }
  }
}
