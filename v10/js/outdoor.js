import * as T from './three.module.js'
import { JIAZI } from './jiazi-data.js'
import { makeGuest } from './characters.js'
import { wishTree } from './layout.js'

const { PI, cos } = Math
const { smoothstep } = T.MathUtils

export function visitorModel(animal, color, index) {
  const branch = '鼠牛虎兔龙蛇马羊猴鸡狗猪'.indexOf(animal)
  const day = JIAZI[branch + 12 * (index % 5)]
  return makeGuest(animal, color, { day, gender: index % 2 ? '女' : '男' })
}

export function outdoor(scene, { post, shade }) {
  const shadow = new T.PlaneGeometry(1.42, .95).rotateX(-PI / 2)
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
    rest(time, visitor)
  }
  animate(0)
  return animate
}
