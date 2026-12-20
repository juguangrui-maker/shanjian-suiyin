export { drum, fairway } from './street-layout.js'
export const grounds = {west:-48,east:48,north:-42,south:42}
export const mainTent = -17
export const mainRadius = 8.2
export const gateDepth = 32
export const arrival = gateDepth+7.5
export const marketGate = -38.5
export const theatre = {x:-30.5,z:-30.6}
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
