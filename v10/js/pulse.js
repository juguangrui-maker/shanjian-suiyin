import { pulses } from './pulse-data.js'
export function musicalFrame(track,time){
  const data=pulses[track]
  if(!data)return {beat:time*2.4,energy:.18,pulse:0}
  const {beats,levels,accents}=data
  let lower=0,upper=beats.length-1
  const tick=100*time
  while(upper-lower>1){
    const mid=(lower+upper)>>1
    if(beats[mid]<=tick)lower=mid
    else upper=mid
  }
  const fraction=(tick-beats[lower])/(beats[upper]-beats[lower])
  const beat=(lower+fraction)*2*Math.PI
  const frame=Math.floor(time*4)
  const tail=levels[frame]||0
  const power=(tail+((levels[frame+1]||0)-tail)*(time*4-frame))*.01
  const envelope=Math.max(0,Math.min(1,time*1.55,(levels.length/4-time)/2.3))
  const energy=envelope*(.13+.87*power)
  const accent=accents[fraction>.5?upper:lower]*.01
  return {beat,energy,pulse:energy*(.48+.52*accent)*(.5+.5*Math.cos(beat))**4}
}
