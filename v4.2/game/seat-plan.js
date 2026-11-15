const ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

const RITUAL_SEATS = {
  羊: {relation: '值太岁', practice: '拜太岁', zone: '北庭 · 礼岁席', x: -.85, z: 2},
  牛: {relation: '冲太岁', practice: '化太岁', zone: '南庭 · 安岁席', x: .85, z: 5.6},
  狗: {relation: '刑破太岁', practice: '化太岁', zone: '西庭 · 和岁席', x: -4.25, z: 3.8},
  鼠: {relation: '害太岁', practice: '化太岁', zone: '东庭 · 宁岁席', x: 4.25, z: 3.8},
};

export function seatForBirthYear(year, currentYear = new Date().getFullYear()) {
  const number = Number(year);
  if (!Number.isInteger(number) || number < 1900 || number > currentYear) return null;
  const animal = ANIMALS[((number - 2020) % 12 + 12) % 12];
  const special = RITUAL_SEATS[animal];
  const side = number % 2 ? -1 : 1;
  return {
    birthYear: number,
    animal,
    relation: special?.relation || '平岁祈福',
    practice: special?.practice || '祈福听音',
    zone: special?.zone || (side < 0 ? '西庭 · 祈福席' : '东庭 · 祈福席'),
    x: special?.x ?? side * 2.55,
    z: special?.z ?? 5.6,
    boundaryNote: '仅按公历出生年份估算生肖；年初出生可能跨农历或节气边界，正式安排需由工作人员核对。',
  };
}
