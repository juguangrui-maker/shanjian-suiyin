const palettes = {
  海中金: ['#15516b', '#e5d9b8', '#ffcb66', '#839fa9', '深海金', '浅滩银金'],
  炉中火: ['#af3525', '#ff9872', '#ffc156', '#913446', '炉心朱', '炭霞橙'],
  大林木: ['#185940', '#92cf81', '#a6db76', '#326755', '深林翠', '初叶青'],
  路旁土: ['#925128', '#eac081', '#ffcd83', '#926548', '赤赭', '麦穗黄'],
  剑锋金: ['#374974', '#b8d3ee', '#cceafb', '#5063a0', '剑脊蓝', '霜刃银'],
  山头火: ['#bb3b4c', '#ffac98', '#ffb367', '#ae4859', '晚峰绯', '霞桃红'],
  涧下水: ['#136071', '#81dae0', '#84efdd', '#256580', '幽涧青', '泉沫碧'],
  城头土: ['#89483e', '#e1a481', '#ffca84', '#9a5141', '城砖赤', '杏泥褐'],
  白蜡金: ['#88743c', '#f6ebbd', '#fff2b8', '#aa7946', '蜡珀金', '凝脂白'],
  杨柳木: ['#64802f', '#cede87', '#e2fa8c', '#577a47', '新柳绿', '柳芽黄'],
  泉中水: ['#187c88', '#aae9d7', '#9ff9ec', '#277f84', '清泉碧', '水玉青'],
  屋上土: ['#95422c', '#efac73', '#ffc671', '#a34c35', '陶瓦红', '暖檐杏'],
  霹雳火: ['#71366f', '#e2a2e5', '#ffaf80', '#86549c', '雷焰紫', '电光藤'],
  松柏木: ['#114b48', '#84bfa7', '#87dba4', '#2a645e', '松针黛', '柏露青'],
  长流水: ['#28538f', '#8abce9', '#87edff', '#365f94', '长河蓝', '水天蓝'],
  沙中金: ['#b06c1e', '#fad889', '#ffe19a', '#986034', '流沙金', '金沙蜜'],
  山下火: ['#b94727', '#ffb677', '#ffda81', '#ab5439', '丹枫红', '柿灯橘'],
  平地木: ['#467441', '#afd795', '#cbef83', '#4b7545', '青畴绿', '春畦绿'],
  壁上土: ['#885153', '#edb6ac', '#ffd591', '#9d5954', '绛墙褐', '粉壁桃'],
  金箔金: ['#b88a29', '#fff09e', '#ffefa7', '#9c6d26', '鎏金', '薄金黄'],
  覆灯火: ['#a92f57', '#ff97af', '#ffda75', '#a43c58', '灯芯红', '花灯粉'],
  天河水: ['#494592', '#c5bcfa', '#b1dfff', '#605aa7', '星河靛', '月雾紫'],
  大驿土: ['#8d5f36', '#dbbd8f', '#ffdf9e', '#865f3e', '驿道棕', '烟尘米'],
  钗钏金: ['#9c545e', '#f9c9bd', '#ffe4b2', '#ab665b', '玫瑰金', '珠钗粉'],
  桑柘木: ['#3e5c32', '#aac57b', '#daef83', '#597444', '桑叶绿', '嫩柘绿'],
  大溪水: ['#176597', '#8bdaff', '#a4f5ff', '#296b99', '溪石蓝', '晴溪蓝'],
  沙中土: ['#aa703e', '#f2c89b', '#ffdd92', '#a36645', '沙丘赭', '浅沙杏'],
  天上火: ['#cb541d', '#ffc658', '#ffed9c', '#c05b2b', '日轮橙', '朝阳黄'],
  石榴木: ['#7e2740', '#ef8a99', '#ffd170', '#983553', '石榴绛', '榴花红'],
  大海水: ['#193c6a', '#81b6ce', '#81e6ea', '#205276', '沧溟蓝', '潮雾蓝']
}

const cuts = {
  木: { temperament: '清秀', motif: '竹叶', width: .92, height: 1.08, hem: 1.04, cuff: .93, tilt: -.023 },
  火: { temperament: '明快', motif: '焰瓣', width: .96, height: 1.02, hem: 1.16, cuff: 1.12, tilt: -.046 },
  土: { temperament: '敦厚', motif: '叠山', width: 1.12, height: .93, hem: 1, cuff: 1.04, tilt: .02 },
  金: { temperament: '英挺', motif: '菱花', width: 1.06, height: 1.04, hem: .96, cuff: .9, tilt: -.03 },
  水: { temperament: '温润', motif: '流波', width: .99, height: .98, hem: 1.11, cuff: 1.16, tilt: .04 }
}

export function dressFor(day) {
  const stem = day?.name?.[0]
  const index = '甲乙丙丁戊己庚辛壬癸'.indexOf(stem)
  const element = '木木火火土土金金水水'[index] ?? '水'
  const yin = index >= 0 && index % 2 === 1
  const palette = palettes[day?.nayin]
  return {
    stem, element, nayin: day?.nayin, polarity: yin ? '阴' : '阳',
    color: palette?.[yin ? 1 : 0] ?? '#448b88',
    accent: palette?.[yin ? 3 : 2] ?? '#ffda81',
    colorName: palette?.[yin ? 5 : 4] ?? '青碧',
    ...cuts[element],
    width: cuts[element].width * (yin ? .965 : 1.035),
    height: cuts[element].height * (yin ? .986 : 1.014)
  }
}
