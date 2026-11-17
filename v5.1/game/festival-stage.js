import {T, avatar, label, mesh} from './world.js';

const boxGeometry = new T.BoxGeometry(1, 1, 1);
const cylinderGeometry = new T.CylinderGeometry(1, 1, 1, 16);
const material = (color, extra = {}) => new T.MeshStandardMaterial({
  color, roughness: .78, ...extra
});
const box = (parent, mat, x, y, z, width, height, depth) =>
  mesh(boxGeometry, mat, parent, x, y, z, width, height, depth);
const column = (parent, mat, x, y, z, radius, height) =>
  mesh(cylinderGeometry, mat, parent, x, y, z, radius, height, radius);

export function buildFestivalStage(world, parent) {
  const stage = new T.Group();
  stage.position.set(-66, 0, 42);
  parent.add(stage);
  world.stage = stage;

  const foundation = material('#25312f', {metalness: .18});
  const facing = material('#34403d', {metalness: .25});
  const floor = material('#6b6352', {roughness: .62});
  const bronze = material('#c1a36b', {metalness: .65, roughness: .32});
  const charcoal = material('#14272c', {metalness: .15});
  const acoustic = material('#28434a', {metalness: .25});
  const lampMat = material('#edc78b', {
    emissive: '#dca657', emissiveIntensity: .8
  });

  // A square timber base supports the three round ritual platforms.
  box(stage, foundation, 0, .38, 0, 19.1, .76, 17.8);
  box(stage, facing, 0, .76, 0, 18.4, .12, 17.1);
  column(stage, floor, 0, .95, 0, 8.2, .28);
  column(stage, material('#d8d0b8'), 0, 1.17, 0, 5.75, .2);
  column(stage, material('#e8dfc7'), 0, 1.32, 0, 3.12, .13);
  for (const [radius, y, width] of [[9.34, .12, .075], [8.78, .7, .065], [8.22, 1.12, .055]]) {
    const rim = mesh(new T.TorusGeometry(radius, width, 6, 96), bronze, stage, 0, y, 0);
    rim.rotation.x = -Math.PI / 2;
  }
  for (const radius of [5.76, 3.13]) {
    const trim = mesh(new T.TorusGeometry(radius, .045, 6, 80), bronze, stage, 0, radius < 4 ? 1.39 : 1.27, 0);
    trim.rotation.x = -Math.PI / 2;
  }
  for (let i = 0; i < 5; i++) {
    box(stage, i % 2 ? facing : floor, 0, .17 + i * .18,
      9.75 + i * .45, 5.4 - i * .2, .19, .8);
  }

  const backWall = new T.Group();
  backWall.position.z = -6.1;
  stage.add(backWall);
  box(backWall, foundation, 0, 4.25, -.48, 15.6, 7.4, .7);
  box(backWall, bronze, 0, 4.2, -.05, 13.8, 6.45, .08);
  box(backWall, charcoal, 0, 4.2, .05, 13.55, 6.22, .08);
  world.stagePanels = [];
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 1.86;
    const height = 3.3 + (3 - Math.abs(i - 3)) * .8;
    const panel = box(backWall, material('#173d49', {
      emissive: '#2f7180', emissiveIntensity: .32, metalness: .3
    }), x, 1.15 + height / 2, .16, 1.57, height, .05);
    world.stagePanels.push(panel);
    box(backWall, bronze, x, 1.15 + height, .22, 1.6, .035, .06);
  }
  const title = label('山 谷 音 乐 台', 6.2, '#f1e5cc');
  title.position.set(0, 8.43, -6.45);
  stage.add(title);

  // Open steel and timber trusses frame the performers without hiding the stage.
  for (const side of [-1, 1]) {
    box(stage, foundation, side * 8.35, 4.7, -3.5, .52, 8.6, .75);
    box(stage, bronze, side * 8.35, 8.98, -3.5, .65, .14, 1.1);
    box(stage, acoustic, side * 9.45, 3.05, -1.15, 1.25, 5.1, 2.8);
    for (let i = 0; i < 3; i++) {
      box(stage, charcoal, side * 9.45, 1.55 + i * 1.42, .38, 1.04, 1.16, .12);
      box(stage, bronze, side * 9.45, 1.55 + i * 1.42, .45, .84, .035, .06);
    }
  }
  box(stage, charcoal, 0, 9.38, -3.5, 17.7, .25, 6.9);
  box(stage, bronze, 0, 9.32, .02, 18.05, .09, .13);
  for (const side of [-1, 1]) {
    box(stage, bronze, side * 8.82, 9.36, -3.5, .085, .1, 7);
  }
  box(stage, foundation, 0, 8.95, -3.5, 17.2, .42, .92);
  for (const z of [-5.2, -3.5, -1.8]) {
    box(stage, facing, 0, 8.74, z, 16.4, .12, .12);
    for (let x = -7.3; x <= 7.3; x += 2.45) {
      const lamp = mesh(new T.CylinderGeometry(.18, .23, .42, 10),
        lampMat, stage, x, 8.48, z);
      lamp.rotation.x = Math.PI / 2.5;
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 1.48;
    const note = mesh(new T.TorusGeometry(.2 + (i % 3) * .08, .035, 6, 24),
      bronze, stage, x, 4.4 + Math.sin(i * 1.7) * 1.25, -5.54);
    note.rotation.y = .18 * i;
  }
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 768;screenCanvas.height = 512;
  const screenTexture = new T.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = T.SRGBColorSpace;
  const screenMat = new T.MeshBasicMaterial({map: screenTexture, toneMapped: false});
  for (const side of [-1, 1]) {
    const screen = new T.Group();
    screen.position.set(side * 17.1, 6.3, -4.0);
    screen.rotation.y = -side * .18;
    stage.add(screen);
    box(screen, foundation, 0, 0, -.4, 10.8, 8.2, .7);
    box(screen, bronze, 0, 0, -.01, 10.2, 7.6, .1);
    mesh(new T.PlaneGeometry(9.75, 7.15), screenMat, screen, 0, 0, .07);
    for (const x of [-5.2, 5.2]) {
      box(screen, foundation, x, -4.9, -.4, .52, 2.1, .7);
      box(screen, acoustic, x, -6.5, -.35, 1.15, 2.1, 1.1);
    }
    for (const y of [-3.9, 3.9]) box(screen, bronze, 0, y, .04, 10.5, .1, .12);
  }
  world.updateStageScreens = (time = 0, level = 0, title = '山有四时') => {
    const g = screenCanvas.getContext('2d');
    g.fillStyle = '#142a2a';g.fillRect(0, 0, 768, 512);
    g.strokeStyle = '#bdaf88';g.lineWidth = 3;g.strokeRect(25, 25, 718, 462);
    g.strokeStyle = '#567e7e';g.lineWidth = 1;g.strokeRect(38, 38, 692, 436);
    g.textAlign = 'center';g.fillStyle = '#d9c69a';
    g.font = '26px serif';g.fillText('应 气 · 山 谷 音 乐 台', 384, 83);
    const pulse = 1 + Math.min(.12, level * .22);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6 - Math.PI / 2, r = 154 * pulse;
      const x = 384 + Math.cos(a) * r, y = 266 + Math.sin(a) * r;
      g.beginPath();g.arc(x, y, i === Math.floor(time / 8) % 12 ? 12 : 6, 0, Math.PI * 2);
      g.fillStyle = i === Math.floor(time / 8) % 12 ? '#c65d4a' : '#bcae84';g.fill();
    }
    g.beginPath();g.arc(384, 266, 118 * pulse, 0, Math.PI * 2);
    g.lineWidth = 8;g.strokeStyle = '#aebca8';g.stroke();
    g.beginPath();g.arc(384, 266, 87, 0, Math.PI * 2);
    g.lineWidth = 2;g.strokeStyle = '#c65d4a';g.stroke();
    g.fillStyle = '#f0e5c9';g.font = 'bold 40px serif';
    g.fillText(title.slice(0, 10), 384, 278);
    g.fillStyle = '#b3c9c1';g.font = '20px serif';
    g.fillText('十二律位 · 四时流转', 384, 448);
    screenTexture.needsUpdate = true;
  };
  world.updateStageScreens();

  // The chamber and bamboo pipes make the ritual origin legible behind the players.
  const chamber = new T.Group();
  chamber.position.set(0, 1.5, -4.75);
  stage.add(chamber);
  const gauze = material('#d6cfb6', {transparent: true, opacity: .28, side: T.DoubleSide, depthWrite: false});
  for (const x of [-2.45, 2.45]) {
    column(chamber, bronze, x, 1.8, 0, .075, 3.6);
    const curtain = mesh(new T.PlaneGeometry(2.25, 3.1), gauze, chamber, x * .5, 1.8, .04);
    curtain.rotation.y = x < 0 ? -.27 : .27;
  }
  box(chamber, bronze, 0, 3.6, 0, 5, .12, .14);
  for (let i = 0; i < 12; i++) {
    const height = .7 + (11 - i) * .092;
    column(chamber, material('#b5aa79'), (i - 5.5) * .32, .34 + height / 2, -.45, .075, height);
  }
  const metal = material('#b59b67', {metalness: .62, roughness: .32});
  const stone = material('#a9b8ae', {roughness: .5});
  for (const side of [-1, 1]) {
    box(stage, foundation, side * 6.3, 2.05, -2.9, .16, 2.4, .2);
    box(stage, bronze, side * 6.3, 3.33, -2.9, 2.4, .1, .24);
    for (let i = 0; i < 5; i++) {
      const chime = mesh(new T.CylinderGeometry(.12, .2, .45 + i * .045, 8),
        side < 0 ? stone : metal, stage, side * 6.3 + (i - 2) * .43, 2.8, -2.9);
      chime.rotation.z = Math.PI / 2;
    }
  }

  world.stageLights = [];
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const x = Math.sin(angle) * 8, z = Math.cos(angle) * 8;
    const light = column(stage, lampMat, x, 1.34, z, .17, .44);
    world.stageLights.push(light);
  }
  world.performers = [];
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 1.55;
    const z = -1.3 + Math.abs(i - 3) * .34;
    const performer = avatar(i % 2 ? '#b0aa91' : '#344b51');
    performer.position.set(x, 1.43, z);
    stage.add(performer);
    world.performers.push(performer);
    box(stage, charcoal, x, 2.32, z + .96, 1.32, .12, .49);
    for (let string = 0; string < 5; string++) {
      box(stage, bronze, x, 2.39, z + .77 + string * .09, 1.18, .01, .012);
    }
  }
  for (let i = 0; i < 3; i++) {
    const drum = column(stage, foundation, (i - 1) * 3.2, 1.56, -4.1,
      .48 + i * .04, .78);
    drum.rotation.y = i * .4;
    const skin = mesh(new T.CircleGeometry(.5 + i * .04, 24),
      floor, stage, (i - 1) * 3.2, 1.97, -4.1);
    skin.rotation.x = -Math.PI / 2;
  }

  const seatFrame = material('#485b57', {metalness: .45});
  const canvasCloth = material('#a97862', {side: T.DoubleSide, roughness: .9});
  const matCloth = material('#6c8476');
  const cushionRim = material('#b6a77e');
  const audienceCloth = [material('#657d70'), material('#9eaa98'), material('#aa866e')];
  const dummy = new T.Object3D();
  const placements = [];
  const aisle = a => Math.abs(a) < .095 || Math.abs(Math.abs(a) - .75) < .06;
  for (const [type, radii, density] of [
    ['mat', [10.7, 11.9, 13.1], 21],
    ['chair', [14.7, 16.3, 17.9], 25],
    ['standing', [19.2, 20.55, 21.9], 29],
  ]) {
    radii.forEach((radius, row) => {
      const n = density + row * 2;
      for (let j = 0; j < n; j++) {
        const angle = -1.03 + (j + .5) / n * 2.06;
        if (aisle(angle)) continue;
        placements.push({type, x: Math.sin(angle) * radius, z: Math.cos(angle) * radius, angle, row, j});
      }
    });
  }
  function instances(geometry, mat, members, parts) {
    const group = new T.InstancedMesh(geometry, mat, members.length * parts.length);
    let n = 0;
    for (const item of members) for (const part of parts) {
      const [px, py, pz, sx, sy, sz, tilt = 0] = part;
      const c = Math.cos(item.angle), s = Math.sin(item.angle);
      dummy.position.set(item.x + px * c + pz * s, py, item.z - px * s + pz * c);
      dummy.rotation.set(tilt, item.angle, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      group.setMatrixAt(n++, dummy.matrix);
    }
    group.instanceMatrix.needsUpdate = true;
    group.castShadow = false;
    group.receiveShadow = true;
    stage.add(group);
  }
  const mats = placements.filter(p => p.type === 'mat');
  const chairs = placements.filter(p => p.type === 'chair');
  const standing = placements.filter(p => p.type === 'standing');
  instances(new T.CylinderGeometry(1, 1, 1, 12), cushionRim, mats, [[0, .08, 0, .52, .13, .52]]);
  instances(new T.CylinderGeometry(1, 1, 1, 12), matCloth, mats, [[0, .16, 0, .46, .08, .46]]);
  // Sling seats, angled backs and four splayed legs read as folding camp chairs.
  instances(boxGeometry, canvasCloth, chairs, [[0, .49, 0, .88, .1, .72], [0, .96, .43, .9, .86, .12, -.19]]);
  instances(boxGeometry, seatFrame, chairs, [
    [-.41, .49, -.31, .07, .92, .07, -.2], [.41, .49, -.31, .07, .92, .07, -.2],
    [-.41, .49, .34, .07, .92, .07, .19], [.41, .49, .34, .07, .92, .07, .19],
    [-.43, 1.02, .45, .06, .95, .06, -.19], [.43, 1.02, .45, .06, .95, .06, -.19],
    [-.44, .7, .05, .08, .07, .92], [.44, .7, .05, .08, .07, .92],
  ]);
  // Outer ring stays open to the sky; simple silhouettes give it human scale.
  instances(new T.CylinderGeometry(1, 1, 1, 7), audienceCloth[0], standing.filter((_, i) => i % 3 === 0), [[0, 1.12, 0, .28, 1.05, .22]]);
  instances(new T.CylinderGeometry(1, 1, 1, 7), audienceCloth[1], standing.filter((_, i) => i % 3 === 1), [[0, 1.12, 0, .28, 1.05, .22]]);
  instances(new T.CylinderGeometry(1, 1, 1, 7), audienceCloth[2], standing.filter((_, i) => i % 3 === 2), [[0, 1.12, 0, .28, 1.05, .22]]);
  instances(new T.SphereGeometry(1, 8, 6), material('#c8b99e'), standing, [[0, 1.86, 0, .18, .2, .18]]);
  const zoneLine = material('#b19e6a', {emissive: '#6d5c39', emissiveIntensity: .2});
  for (const radius of [10.1, 14, 18.55, 22.35]) {
    const arc = mesh(new T.TorusGeometry(radius, .035, 4, 72, 2.07), zoneLine, stage, 0, .035, 0);
    arc.rotation.set(-Math.PI / 2, 0, -.535);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const radius = 11 + i * 2;
      const angle = side * 1.12;
      column(stage, lampMat, Math.sin(angle) * radius, .65,
        Math.cos(angle) * radius, .07, 1.3);
    }
  }
  world.festivalSeats = {cushions: mats.length, campChairs: chairs.length, standing: standing.length};
  return stage;
}
