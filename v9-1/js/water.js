export const suites=[
  ['天河水','借月续灯','丙午','丁未','月光越过星河，落在一盏灯里。'],
  ['涧下水','石隙有路','丙子','丁丑','石隙间，一线天光照亮脚下的路。'],
  ['泉中水','留给你的一音','甲申','乙酉','一眼清泉，等另一声回答。'],
  ['长流水','万里如约','壬辰','癸巳','长河送舟，回望时灯还亮着。'],
  ['大溪水','追过青石','甲寅','乙卯','溪水越过黑石，银光追上脚步。'],
  ['大海水','潮尽归家','壬戌','癸亥','海声退去，岸上亮起一扇窗。']
]
export const tracks=Object.fromEntries(suites.flatMap(([nayin,title,first,second,verse],index)=>
  ['A','B'].map(version=>['0'+(index+1)+version,{nayin,title:title+' · '+version,verse,pair:[first,second],version,level:.84}])
))
export const places={
  arrival:'04',concert:'06',taisui:'01',self:'03',release:'02',blessing:'03',wealth:'05',love:'04',
  spring:'03',summer:'05',autumn:'04',winter:'06'
}
export function resolveTrack(key,version='A') {
  if(tracks[key])return key
  if(!places[key])throw new Error('未找到曲目：'+key)
  return places[key]+version
}
export function forGuest(profile) {
  const index=suites.findIndex(suite=>suite[0]===profile.nayin)
  const guest={金:6,木:3,土:2,火:5}
  const suite=index<0?guest[profile.element]:index+1
  return {matched:index>=0,key:'0'+suite,nayin:suites[suite-1][0],title:suites[suite-1][1]}
}
export function alternate(track) {
  return track.slice(0,2)+(track.endsWith('A')?'B':'A')
}
