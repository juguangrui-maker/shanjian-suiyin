export const animals='鼠牛虎兔龙蛇马羊猴鸡狗猪'
const branches='子丑寅卯辰巳午未申酉戌亥'
export const wishes=['家宅','事业','健康','爱情','丰足','心安','学业']
export const moods=['平和','倦了','心乱','有所盼']
export const counselByWish=['一灯照庭，归人有候。','履之有恒，长路有光。','愿朝暮有常，四时安舒。','愿相见有欢，相处有容。','愿耕耘有应，衣食有余。','愿心有所栖，夜有所安。','一页一程，眼前渐明。']
export const counselByMood=['水不争先，月自来照。','长路至此，可暂卸行囊。','千头万绪，且随一水东流。','心中有种，静候其荣。']
export const signs={
  值:['#ff8363','守岁','岁序重逢，先把一盏灯留给自己。','守心如守灯，风来亦有光。'],
  冲:['#70d4ef','缓行','两水相迎，留一寸回旋的地方。','急处缓一息，两岸自成桥。'],
  刑:['#ffc16e','解结','心有千结，不必一夕尽解。','一念宽处，千丝自舒。'],
  破:['#cfb0ed','修补','金线补旧痕，缺处亦可生光。','愿旧隙可弥，新枝有依。'],
  害:['#72dab1','澄明','雾中未见来路，先听彼此一言。','雾散见青山，言和心自明。'],
  平:['#f5edd6','惜常','平常日子，也值得郑重相迎。','一饭一茶，皆是好光阴。']
}
const sets={冲:'子午 丑未 寅申 卯酉 辰戌 巳亥',刑:'子卯 寅巳 巳申 申寅 丑戌 戌未 未丑 辰辰 午午 酉酉 亥亥',破:'子酉 丑辰 寅亥 卯午 巳申 未戌',害:'子未 丑午 寅巳 卯辰 申亥 酉戌'}
export function relationship(animal,annual='未'){
  const branch=branches[animals.indexOf(animal)]
  if(!branch||!branches.includes(annual))throw Error('请确认生肖与值年地支')
  const types=branch===annual?['值']:[]
  for(const [type,pairs] of Object.entries(sets)){
    if(pairs.split(' ').some(pair=>pair===branch+annual||pair===annual+branch))types.push(type)
  }
  if(!types.length)types.push('平')
  const type=types[0]
  const [color,practice,words,poem]=signs[type]
  return {animal,branch,annual,types,type,color,practice,words,poem,label:types.map(key=>key+'太岁').join(' · ')}
}
export function bellName(day) {
  return '角角徵徵宫宫商商羽羽'['甲乙丙丁戊己庚辛壬癸'.indexOf(day.name[0])]
}
export function yearSlot(year){
  return ((year-1984)%60+60)%60
}
export function nameCard(guest){
  const rows=Object.entries(signs).map(([key,[color,meaning]])=>
    '<span style="--jade:'+color+'" class="'+(guest.types.includes(key)?'lit':'')+'">'+key+'<small>'+meaning+'</small></span>')
  return '<div class="lanes">'+rows.join('')+'</div>'
}
export function describe(guest) {
  return '属'+guest.animal+' · '+guest.label+'　/'+guest.practice
}
