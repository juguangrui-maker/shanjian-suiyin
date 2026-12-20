export { drum, fairway } from './street-layout.js'
export const grounds = {west:-48,east:48,north:-60,south:55}
export const mainTent = -17
export const mainRadius = 8.2
export const gateDepth = 32
export const arrival = 49
export const marketGate = -38.5
export const theatre = {x:-30.5,z:-36.6,entry:13.7}
export const retreats = [
  {id:'school',name:'弦歌学堂',x:0,z:-45,action:'入学堂 · 行礼诵读'},
  {id:'reading',name:'听雨书舍',x:26,z:-51,track:'ink',action:'随手翻开一本'},
  {id:'coffee',name:'松间咖啡',x:40,z:-42,track:'coffee',action:'捧一杯咖啡'},
  {id:'tea',name:'竹里茶亭',x:10,z:-46,track:'tea',action:'沏一盏春茶'},
  {id:'care',name:'栖心帐',x:-11,z:-45,action:'留片刻给自己'}
]
export const benches=[]
for(const side of [-1,1]){
  for(let row=0;row<6;row++){
    for(let column=0;column<7;column++){
      const left=side*(2.04+column*1.32+(column>=4?1.23:0))
      const depth=10.26+row*1.68-left*left*.016+(row>=3?1.12:0)
      benches.push({left,depth,row,column,side,reserved:side===-1&&column===0&&row===0})
    }
  }
}
export const wishTree = {x:-19,z:8.2}
export const pavilionSite = {x:24.6,z:7.44}
export const pond = {x:17.5,z:19.2}
export const crossings = [
  {left:0,width:9.6,north:9.5,south:19.65},
  {left:pavilionSite.x,width:4.24,north:pavilionSite.z+3.32,south:21.22},
  {left:-31,width:4.6,north:13.29,south:21.7}
]
export function insideGrounds(left,depth){
  return left>grounds.west && left<grounds.east && depth>grounds.north && depth<grounds.south
}
