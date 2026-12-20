import * as T from './three.module.js'
import { insideGrounds,mainTent,mainRadius,drum,theatre,retreats } from './layout.js'
import { findRoute } from './navigation.js'

export function makeTravel(canvas,camera,canWalk,onAction,unlock) {
  const stick = document.querySelector('#stick')
  const keys = new Set()
  const held = new Map()
  const axis = new T.Vector2()
  const caster = new T.Raycaster()
  const aim = new T.Vector3()
  const entrance=mainTent+mainRadius
  const door = new T.Box3(new T.Vector3(-3.65,.04,entrance-2.1),new T.Vector3(3.65,6.3,entrance+.24))
  const intersection = new T.Vector3()
  const bearing = spot=>spot.id==='market'? Math.PI/2 : spot.id==='wish'?.74:spot.yaw??0
  const clock = () => performance.now()
  let world, director, player, goal, route = [], joystick, lastTurn = -10000
  const blocked = (left,depth) => world.blocks.some(block=>
    (left-block.x)**2+(depth-block.z)**2 < (block.r+.32)**2)
  function canMove(left,depth) {
    const within=world.wide?insideGrounds(left,depth):Math.abs(left)<25 && Math.abs(depth)<27
    return within && !blocked(left,depth)
  }
  function stop() {
    goal = null
    route = []
  }
  function reset() {
    stop()
    lastTurn = -10000
    keys.clear()
    held.clear()
    joystick = null
    axis.set(0,0)
    stick.firstChild.style.transform = ''
  }
  function setSpace(area,rig,actor) {
    reset()
    world = area
    director = rig
    player = actor
  }
  function go(point) {
    stop()
    route = findRoute(player.position,point,canMove)
    if(route.length) {
      goal = point
      lastTurn = -10000
    }
    return !!goal
  }
  function nearest() {
    let choice, distance = Infinity
    for(const spot of world.spots) {
      const gap = Math.hypot(spot.x-player.position.x,spot.z-player.position.z)
      if(gap < spot.radius && gap < distance) {
        distance = gap
        choice = spot
      }
    }
    return choice
  }
  function update(dt) {
    const tilt = new T.Vector2(axis.x,axis.y)
    const pressed = (...names)=>Number(names.some(name=>keys.has(name)))
    tilt.x += pressed('d','arrowright')-pressed('a','arrowleft')
    tilt.y += pressed('s','arrowdown')-pressed('w','arrowup')
    const position = player.position
    const far=world.wide && goal && Math.hypot(position.x-goal.x,position.z-goal.z)>6
    const speed = dt*(keys.has('shift')?7.5:far?6.35:4.15)
    let heading, moving = false, focus = null
    if(tilt.length()>.12) {
      stop()
      const rotation = director.yaw
      heading = Math.atan2(tilt.x,tilt.y)+rotation
      const stride = speed*Math.min(1,tilt.length())
      const left = position.x+Math.sin(heading)*stride
      const depth = position.z+Math.cos(heading)*stride
      if(canMove(left,depth)) {
        position.set(left,position.y,depth)
        moving = true
      } else if(Math.abs(left-position.x)>.0001 && canMove(left,position.z)) {
        position.x = left
        moving = true
      } else if(Math.abs(depth-position.z)>.0001 && canMove(position.x,depth)) {
        position.z = depth
        moving = true
      }
    } else if(route.length) {
      const next = route[0]
      const distance = Math.hypot(next.x-position.x,next.z-position.z)
      heading = Math.atan2(next.x-position.x,next.z-position.z)
      const stride = Math.min(distance,speed)
      position.x += stride*Math.sin(heading)
      position.z += stride*Math.cos(heading)
      moving = true
      if(clock()-lastTurn>1800 && distance>.55) {
        focus = aim.set(next.x,1.52,next.z)
        if(goal.id && distance<3 && route.length===1) {
          const advance = (3-distance)*1.4
          focus.x -= advance*Math.sin(bearing(goal))
          focus.z -= advance*Math.cos(bearing(goal))
        }
      }
      if(distance<=speed) {
        route.shift()
        if(!route.length) {
          if(goal.id && clock()-lastTurn>1800) {
            const yaw = bearing(goal)
            director.face(yaw)
            heading = yaw+Math.PI
          }
          goal = null
        }
      }
    }
    if(moving) {
      const offset = heading-player.rotation.y
      player.rotation.y += Math.atan2(Math.sin(offset),Math.cos(offset))*(1-Math.exp(-dt*16))
      if(!goal && !tilt.length()) player.rotation.y = heading
    }
    return {moving,focus,goal}
  }
  function tap(event) {
    caster.setFromCamera({x:event.clientX/innerWidth*2-1,y:1-event.clientY/innerHeight*2},camera)
    let hit, distance=Infinity
    for(const spot of world.spots) {
      if(!spot.shop && !spot.profile && !retreats.some(site=>site.id===spot.id) && !['annex','first','self','market','stage','drum','custom'].includes(spot.id)) continue
      const yaw=bearing(spot)
      const offset=spot.shop?2.38:({stage:theatre.entry,market:3.97,custom:3.92})[spot.id]??5.14
      const center=spot.id==='drum'?new T.Vector3(drum.x,1.21,drum.z):
        new T.Vector3(spot.x-offset*Math.sin(yaw),spot.shop?1.74:2.25,spot.z-offset*Math.cos(yaw))
      const radius=spot.shop?2.05:spot.id==='stage'?6.3:spot.id==='drum'?1.55:2.72
      if(caster.ray.intersectSphere(new T.Sphere(center,radius),intersection)){
        const gap=camera.position.distanceTo(intersection)
        if(gap<distance && gap>1.1){
          distance=gap
          hit=spot
        }
      }
    }
    const main = world.spot('main')
    if(main && camera.position.z>entrance+1 && player.position.z>entrance+.1 && caster.ray.intersectBox(door,intersection) && camera.position.distanceTo(intersection)<distance) {
      if(nearest()===main) onAction()
      else go(main)
      return
    }
    const floor = caster.intersectObject(world.ground,false)[0]
    if(hit && (!floor || floor.distance>distance)){
      if(nearest()===hit) onAction()
      else go(hit)
      return
    }
    if(floor) {
      const spot = world.spots.find(place=>Math.hypot(place.x-floor.point.x,place.z-floor.point.z)<place.radius)
      if(spot && nearest()===spot) onAction()
      else go(spot || floor.point)
    }
  }
  canvas.onpointerdown = event=>{
    unlock()
    if(!canWalk()) return
    canvas.setPointerCapture(event.pointerId)
    if(held.size) for(const prior of held.values()) prior.moved = true
    held.set(event.pointerId,{left:event.clientX,top:event.clientY,moved:held.size>0,total:0})
  }
  canvas.onpointermove = event=>{
    const current = held.get(event.pointerId)
    if(!current || !canWalk()) return
    const dx = event.clientX-current.left, dy = event.clientY-current.top
    current.total += Math.hypot(dx,dy)
    if(current.total>4) current.moved = true
    if(current.moved) {
      lastTurn = clock()
      const other = [...held.values()].find(value=>value!==current)
      if(other) {
        const gap = (left,top)=>Math.hypot(left-other.left,top-other.top)
        director.zoom((gap(current.left,current.top)-gap(event.clientX,event.clientY))*.024)
      } else director.turn(-dx*.005,dy*.004)
    }
    current.left = event.clientX
    current.top = event.clientY
  }
  canvas.onpointerup = event=>{
    const current = held.get(event.pointerId)
    held.delete(event.pointerId)
    if(current && !current.moved && canWalk()) tap(event)
  }
  canvas.onpointercancel = event=>held.delete(event.pointerId)
  canvas.onwheel = event=>{
    event.preventDefault()
    if(canWalk()) director.zoom(event.deltaY*.006)
  }
  canvas.oncontextmenu = event=>event.preventDefault()
  function dragStick(event) {
    if(joystick!==event.pointerId) return
    const rect = stick.getBoundingClientRect()
    axis.set(event.clientX-rect.left-rect.width/2,event.clientY-rect.top-rect.height/2)
    axis.multiplyScalar(1/(rect.width*.32)).clampLength(0,1)
    stick.firstChild.style.transform = 'translate('+axis.x*28+'px,'+axis.y*28+'px)'
  }
  stick.onpointerdown = event=>{
    if(!canWalk() || joystick!=null) return
    unlock()
    joystick = event.pointerId
    stick.setPointerCapture(joystick)
    dragStick(event)
  }
  stick.onpointermove = dragStick
  stick.onlostpointercapture = stick.onpointercancel = event=>{
    if(event.pointerId!==joystick) return
    joystick = null
    axis.set(0,0)
    stick.firstChild.style.transform = ''
  }
  addEventListener('keydown',event=>{
    if(document.querySelector('dialog[open]')) return
    const key = event.key.toLowerCase()
    if(key==='e' || (key===' ' && document.activeElement.tagName!=='BUTTON')) {
      event.preventDefault()
      if(!event.repeat) {
        unlock()
        onAction()
      }
      return
    }
    if(!canWalk()) return
    if(key==='r') director.reset()
    if(['w','a','s','d','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(key)) {
      event.preventDefault()
      keys.add(key)
    }
  })
  addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()))
  addEventListener('blur',reset)
  return {setSpace,go,stop,reset,nearest,update}
}
