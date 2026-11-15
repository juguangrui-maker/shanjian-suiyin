const ROLES = [
  {key:'year', pillar:'年柱', theme:'祈年', meaning:'把愿望放进新的一年', scene:'wish'},
  {key:'month', pillar:'月柱', theme:'外境', meaning:'调整与周围环境相处的节奏'},
  {key:'day', pillar:'日柱', theme:'本命', meaning:'聆听自己的主题声音', scene:'self'},
  {key:'time', pillar:'时柱', theme:'内境', meaning:'把注意力带回内在', scene:'meditation'},
];
const ELEMENTS = {
  木:{tone:'角', scene:'love', image:'生长与舒展'},
  火:{tone:'徵', scene:'love', image:'温度与光亮'},
  土:{tone:'宫', scene:'wealth', image:'承托与安定'},
  金:{tone:'商', scene:'wealth', image:'清明与收束'},
  水:{tone:'羽', scene:'self', image:'流动与沉静'},
};
const GUIDES = {
  year: image => `以${image}作为祈年的起点，给新的一年留下一句具体的祝愿。`,
  month: image => `借${image}观察身边的工作、关系与环境，选一处可以放慢的节奏。`,
  day: image => `在${image}的声音意象里听见自己；这是本命主题试听，不是性格或吉凶断语。`,
  time: image => `把${image}带回呼吸与身体，给内在留一段不必回应外界的时间。`,
};

export function calculatePersonalSound(Solar, date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) throw new Error('请填写完整的公历出生日期和当地出生时间。');
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const valid = new Date(Date.UTC(year, month - 1, day));
  if (year < 1900 || year > new Date().getFullYear() || valid.getUTCFullYear() !== year || valid.getUTCMonth() !== month - 1 || valid.getUTCDate() !== day || hour > 23 || minute > 59) {
    throw new Error('日期或时间无效，请按实际出生地的当地时间填写。');
  }
  const chart = Solar.fromYmdHms(year, month, day, hour, minute, 0).getLunar().getEightChar();
  return ROLES.map(role => {
    const key = role.key === 'time' ? 'Time' : role.key[0].toUpperCase() + role.key.slice(1);
    const nayin = chart[`get${key}NaYin`]();
    const element = nayin.slice(-1);
    const association = ELEMENTS[element];
    if (!association) throw new Error('无法识别该时刻的纳音，请检查出生资料。');
    return {...role, ganzhi:chart[`get${key}`](), nayin, element, tone:association.tone,
      image:association.image, reading:GUIDES[role.key](association.image), scene:role.scene || association.scene};
  });
}
