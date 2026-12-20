export const grounds = {west:-25,east:25,north:-27,south:27}
export const mainTent = -9.8
export const marketGate = -21.45
export const theatre = {x:-16.75,z:-21.2}
export const fairway = {
  gate:17.6, exit:20.6, stage:-20.65, rows:[10.7,3.5,-5.6,-12.9],
  shops:[7.55,8.2,8.2,7.5], width:5.95, end:21.9
}
export const drum = {x:-5.86,z:-1.05}
export function insideGrounds(left,depth){
  return left>grounds.west && left<grounds.east && depth>grounds.north && depth<grounds.south
}
