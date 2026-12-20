export function stageFor(progress) {
  if(progress<.09)return 'intro'
  if(progress<.23)return 'quiet'
  if(progress<.47)return 'listen'
  if(progress<.62)return 'release'
  if(progress<.77)return 'wish'
  if(progress<.9)return 'ring'
  return 'finish'
}

export function frameFor(time,duration,levels,signals={}) {
  const progress=Math.min(1,Math.max(0,signals.progress??time/(duration||1)))
  const phase=signals.phase||stageFor(progress)
  const ring=Math.max(0,1-(signals.sinceRing??10)/2.5)
  return {time:signals.clock??time,progress,...levels,phase,season:signals.season??-1,ring}
}
