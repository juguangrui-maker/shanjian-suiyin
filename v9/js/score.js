export const seasons=['spring','summer','autumn','winter']
export const movements=[
  {title:'开场 · 磬声引路',duration:120,track:'release',line:'礼毕安坐。听一声磬，等它慢慢散去。'},
  {title:'识岁 · 与岁相逢',duration:180,track:'taisui'},
  {title:'听音 · 天河水',duration:120,track:'taisui',line:'天光落在水里，听它缓缓流过。',offer:'ring'},
  {title:'放下 · 随水而去',duration:180,track:'release',line:'想一件此刻可以放下的事。',offer:'release'},
  {title:'祈福 · 为新岁点灯',duration:120,track:'blessing',line:'心里念一个名字，替他留一盏灯。',offer:'wish'},
  {title:'岁音 · 春夏秋冬',duration:720,track:seasons[0]},
  {title:'归山 · 岁岁安和',duration:120,track:'release',line:'磬声渐远。把这一刻的平静带回去。'}
]

export function createScore(music,speed,enter,finish) {
  let index=-1,position=0,lastTime=0,season=-1
  function next() {
    if(index>=movements.length)return
    index++
    if(index===movements.length) {
      music.stop()
      finish()
      return
    }
    position=0
    season=index===5?0:-1
    const movement=movements[index]
    if(index!==2)music.play(movement.track,true)
    lastTime=music.song.currentTime
    enter(movement,index)
  }
  function update() {
    const song=music.song
    if(index<0 || index>=movements.length || song.paused || song.seeking || song.readyState<2)return
    const time=song.currentTime
    const delta=time>=lastTime?time-lastTime:song.duration-lastTime+time
    lastTime=time
    if(Number.isFinite(delta))position+=delta*speed
    if(position>=movements[index].duration)next()
    if(index>=movements.length)return
    const ratio=position/movements[index].duration
    if(index===5){
      const upcoming=Math.min(3,Math.floor(ratio*4))
      if(season!==upcoming) {
        season=upcoming
        music.play(seasons[season],true)
        lastTime=music.song.currentTime
      }
    }
    return {index,ratio,season}
  }
  return {next,update}
}
