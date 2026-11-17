const ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

export const RITUAL_SEATS = Object.freeze([6.0, 7.65, 9.3].flatMap((radius, row) =>
  Array.from({length: 18}, (_, slot) => {
    const angle = -1.18 + (slot + .5) / 18 * 2.36;
    return {id:`r${row}-${slot}`, row, slot,
      x:Math.sin(angle) * radius, z:Math.cos(angle) * radius};
  }).filter(seat => Math.abs(seat.x) > 1.2)
));

const RELATIONS = {
  羊: {relation:'值太岁', practice:'拜太岁', zone:'礼岁席', seatId:'r0-5'},
  牛: {relation:'冲太岁', practice:'化太岁', zone:'安岁席', seatId:'r0-12'},
  狗: {relation:'刑破太岁', practice:'化太岁', zone:'和岁席', seatId:'r1-4'},
  鼠: {relation:'害太岁', practice:'化太岁', zone:'宁岁席', seatId:'r1-13'},
};

export function seatForBirthYear(year, currentYear = new Date().getFullYear()) {
  const number = Number(year);
  if (!Number.isInteger(number) || number < 1900 || number > currentYear) return null;
  const animal = ANIMALS[((number - 2020) % 12 + 12) % 12];
  const special = RELATIONS[animal];
  const seatId = special?.seatId || (number % 2 ? 'r2-5' : 'r2-12');
  const seat = RITUAL_SEATS.find(item => item.id === seatId);
  return {
    birthYear: number, animal, seatId,
    relation: special?.relation || '平岁祈福',
    practice: special?.practice || '祈福听音',
    zone: special?.zone || (number % 2 ? '西侧祈福席' : '东侧祈福席'),
    x: seat.x,
    z: seat.z,
    boundaryNote: '仅按公历出生年份估算生肖；年初出生可能跨农历或节气边界，正式安排需由工作人员核对。',
  };
}
