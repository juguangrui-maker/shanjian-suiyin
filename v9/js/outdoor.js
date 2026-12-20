import * as T from './three.module.js'
import { JIAZI } from './jiazi-data.js'
import { makeGuest } from './characters.js'
import { gateDepth, mainTent, mainRadius, wishTree } from './layout.js'

const { PI, sin, cos, atan2 } = Math
const { smoothstep } = T.MathUtils

export function visitorModel(animal, color, index) {
  const branch = '鼠牛虎兔龙蛇马羊猴鸡狗猪'.indexOf(animal)
  const day = JIAZI[branch + 12 * (index % 5)]
  return makeGuest(animal, color, { day, gender: index % 2 ? '女' : '男' })
}

export function outdoor(scene, { post, shade }) {
  const shadow = new T.PlaneGeometry(1.42, .95).rotateX(-PI / 2)
  const entrance = mainTent + mainRadius
  let serial = 0
  function guest(animal, color, size, left, depth) {
    const model = visitorModel(animal, color, serial++)
    model.scale.setScalar(size)
    model.position.set(left, .046, depth)
    const base = new T.Mesh(shadow, shade)
    base.position.y = .006
    model.add(base)
    scene.add(model)
    return model
  }
  const welcome = guest('狗', '#bd4029', 1, 4.28, gateDepth + 1.14)
  const pilgrim = guest('兔', '#268671', .88, 2.48, gateDepth)
  const line = ['牛', '蛇', '马', '鸡', '猪'].map((animal, index) =>
    guest(animal, ['#276c69', '#ba4633', '#344f71', '#cb8233', '#af3840'][index], .82 + .04 * (index % 3), 0, entrance))
  const path = new T.CatmullRomCurve3([
    [-1.65, .56], [-1.59, -1.3], [-2.02, -2.95], [-2.74, -2.12], [-2.65, -.03],
    [-3.48, 1.52], [-3.71, 3.39], [-2.67, 2.9], [-2.04, 2.06], [-1.74, 1.28]
  ].map(([left, depth]) => new T.Vector3(left, 0, entrance + depth)), true)
  const ahead = new T.Vector3()
  const departure = [1.65, .15, 1.52, 2.52, 2.08]
  const arrival = [4.75, 3.32, 4.73, 4.64, 3.96]
  const friends = [[-2.64, .28], [-2.02, 1.82]].map(([left, depth], index) => {
    const model = guest(index ? '猴' : '羊', index ? '#308475' : '#bb4b30', .9, wishTree.x + left, wishTree.z + depth)
    const { x, z } = model.position
    post('gold', 0xe9b85d, x, .064, z, .51, .063, 'round')
    post('silk', index ? 0xa83422 : 0x215653, x, .105, z, .48, .047, 'round')
    model.position.y = .13
    return { model, neck: model.getObjectByName('neck') }
  })

  function pose(model, visitor, time, yaw, action, progress) {
    const distance = visitor ? (visitor.x - model.position.x) ** 2 + (visitor.z - model.position.z) ** 2 : 0
    const visible = !visitor || (distance > 1.22 && distance < 34 ** 2)
    model.visible = visible
    if (!visible) return
    model.rotation.y = yaw
    const tick = Math.floor(time * 12)
    if (distance > 15 ** 2 && model.userData.lastTick === tick) return
    model.userData.lastTick = tick
    model.userData.expression?.(action === 'wave' || action === 'sitRing' ? 'joy' : 'idle')
    model.userData.pose(time, action, progress)
    return true
  }

  function gate(time, visitor) {
    const cycle = time % 24
    const inward = cycle < 12
    const phase = cycle % 12
    const direction = inward ? 1 : -1
    const walk = smoothstep(phase, .7, 4.9) + smoothstep(phase, 7.1, 11.3) - 1
    pilgrim.position.z = gateDepth + 1.14 - direction * 5.2 * walk
    const turn = smoothstep(phase, 0, .7) + smoothstep(phase, 11.3, 12)
    const face = smoothstep(phase, 4.45, 5.25) - smoothstep(phase, 6.7, 7.55)
    const yaw = PI / 2 + direction * (1 - face) * PI / 2 * sin(turn * PI / 2)
    const moving = (phase > .7 && phase < 4.9) || (phase > 7.1 && phase < 11.3)
    const reply = (phase - 5.22) / 1.54
    pose(pilgrim, visitor, time, yaw, moving ? 'walk' : reply > 0 && reply < 1 ? 'wave' : 'idle', reply)
    const greet = (phase - 4.56) / 1.69
    const target = visitor && !face && Math.hypot(visitor.x - welcome.position.x, visitor.z - welcome.position.z) < 6
      ? visitor : pilgrim.position
    const bearing = atan2(target.x - welcome.position.x, target.z - welcome.position.z)
    const wave = target === visitor ? phase % 4 / 1.95 : greet
    pose(welcome, visitor, time + .32, bearing, wave > 0 && wave < 1 ? 'wave' : 'idle', wave)
  }

  function queue(time, visitor) {
    const step = 4.8
    const phase = time % step
    for (let index = 0; index < line.length; index++) {
      const model = line[index]
      const station = (Math.floor(time / step) + index) % line.length
      const walk = smoothstep(phase, departure[station], arrival[station])
      const ratio = (station + walk) / line.length
      path.getPoint(ratio, model.position)
      path.getPoint((ratio + .004) % 1, ahead)
      const { x, z } = model.position
      model.position.y = .046 + .097 * smoothstep(entrance - z, .04, .51)
      const passing = station === 2
      const hello = (phase - (passing ? 0 : .42)) / 1.16
      const meet = (station === 0 || passing) && hello > 0 && hello < 1
      const yaw = atan2(ahead.x - x, ahead.z - z) + (meet ? sin(hello * PI) * (passing ? 1.39 : .98) : 0)
      const action = walk > 0 && walk < 1 ? 'walk' : meet ? 'wave' : 'idle'
      pose(model, visitor, time + index * .27, yaw, action, hello)
    }
  }

  function rest(time, visitor) {
    for (const [index, { model, neck }] of friends.entries()) {
      const phase = (time + 12 - index * 1.56) % 12
      const reply = phase / 1.42
      const glance = smoothstep(phase, 0, .7) - smoothstep(phase, 1.75, 2.65)
      const yaw = index ? 1.94 : .71
      if (!pose(model, visitor, time + index, yaw, reply < 1 ? 'sitRing' : 'sit', Math.min(1, reply))) continue
      neck.rotation.y += (index ? 1 : -1) * glance * .49
      neck.rotation.x += .066 * cos(time * 1.55 + index) + .12 * glance
    }
  }
  function animate(time, visitor) {
    gate(time, visitor)
    queue(time, visitor)
    rest(time, visitor)
  }
  animate(0)
  return animate
}
