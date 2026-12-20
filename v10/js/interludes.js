export const terms='立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒'.split(' ')
export function seasonalProgram(term,fair=0){
  const season=fair?[0,0,1,2][fair]:Math.floor(Math.max(0,terms.indexOf(term))/6)
  return {piece:['spring','summer','autumn','winter'][season],name:['春泉初醒','荷风入弦','江上归舟','围炉听潮'][season]}
}
const pieces=[
  ['dew','苔上清露',57,62,2,[2,3,5,null,4,3,1,0]],
  ['pine','松针落水',55,58,3,[3,5,4,2,null,1,2,0]],
  ['eave','檐下一滴',53,64,1,[5,4,3,null,2,4,1,2]],
  ['isle','白鹭眠沙',58,60,3,[1,3,4,5,null,3,2,1]],
  ['bamboo','竹影半窗',55,65,2,[0,2,4,null,3,5,4,3]],
  ['cloud','云过空山',50,58,4,[4,5,3,1,2,null,3,0]],
  ['moon','月在浅溪',53,61,3,[5,3,4,2,3,1,null,0]],
  ['ink','砚边微雨',55,56,4,[2,3,null,1,0,2,null,0]],
  ['tea','碧盏浮春',57,60,3,[3,2,1,0,null,1,3,2]],
  ['coffee','暖焙午后',50,66,2,[2,4,5,3,1,null,3,2]]
]
export const prayers=['hearth','path','health','loveSong','harvest','rest','study']
const vows=[
  ['灯火可亲',53,[2,4,3,2,0,2,1,0]],
  ['长风有路',55,[0,1,3,4,5,3,2,0]],
  ['庭前常青',48,[5,3,2,0,1,3,2,0]],
  ['双影照溪',57,[2,3,5,6,5,4,2,0]],
  ['麦浪初晴',52,[1,3,5,4,1,2,3,0]],
  ['一枕星河',50,[5,3,1,0,3,2,1,0]],
  ['卷中见山',54,[0,2,3,5,6,3,1,0]]
]
pieces.push(...vows.map(([title,root,theme],index)=>[prayers[index],title,root,60,index%4+1,theme]))
pieces.push(['seasons','四时·岁岁安和',55,72,2,[0,2,3,5,6,5,3,0]])
pieces.push(['lanterns','太小岁 · 灯归山',55,72,1,[0,2,3,5,4,2,1,0]])
export const interludes=Object.fromEntries(pieces.map(([key,title,root,tempo,voice,theme])=>
  [key,{title,root,tempo,voice,theme,level:.82}]))
const rotation=pieces.slice(0,7).map(([key])=>key)
export function gardenTrack(now=Date.now()){
  const day=Math.floor((now+8*3600000)/86400000)
  return rotation[(day%rotation.length+rotation.length)%rotation.length]
}
