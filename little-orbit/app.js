const pixelPatterns={"&":["001110000","011011000","011011000","001110000","001100000","011110010","110011110","110001100","110011110","011110011"],"@":["001111100","011000110","110111011","110101011","110101011","110111111","110000000","011000000","001111110","000000000"],"#":["000110110","000110110","011111111","011111111","001101100","001101100","111111110","111111110","011011000","011011000"],"%":["011000011","110100110","110101100","011011000","000110000","001100000","011001100","110010110","100010110","000001100"],"!":["000111000","000111000","000111000","000111000","000111000","000111000","000010000","000000000","000111000","000111000"],"?":["001111100","011000110","110000011","000000011","000000110","000011100","000110000","000000000","000110000","000110000"],"+":["000110000","000110000","000110000","111111110","111111110","000110000","000110000","000110000","000000000","000000000"],"*":["000110000","010110100","011111100","001111000","111111110","001111000","011111100","010110100","000110000","000000000"],"$":["000110000","001111110","011110000","110110000","011111000","000111100","000110110","111111100","000110000","000110000"],"→":["000000000","000011000","000001100","000000110","111111111","111111111","000000110","000001100","000011000","000000000"],"⚠":["000010000","000111000","000101000","001101100","001101100","011101110","010000010","110010011","100000001","111111111"],"×":["110000011","111000111","011101110","001111100","000111000","000111000","001111100","011101110","111000111","110000011"]};
function pixelSymbol(symbol){const rows=pixelPatterns[symbol];let d='';rows.forEach((row,y)=>{[...row].forEach((v,x)=>{if(v==='1')d+=`M${x} ${y}h1v1h-1z`})});return `<svg viewBox="0 0 9 10" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}" fill="#143dff"/></svg>`}

const hero = document.querySelector('#hero');
const container = document.querySelector('#objects');
const anchor = document.querySelector('#anchor');
const button = document.querySelector('#magnet');
const symbols = Object.keys(pixelPatterns);
const radius = 100;
const gap = 4;
const objects = [];
let seed = 27;
let pointer = null;
let frame = 0;
let neighbors = [];
let buttonX = 0;
let buttonY = 0;
let clusterX = 0;
let clusterY = 0;
let clusterScale = 1;

function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

for (let i = 0; i < 68; i++) {
  const node = document.createElement('span');
  node.className = 'object';
  node.innerHTML = pixelSymbol(symbols[i % symbols.length]);
  container.append(node);
  objects.push({ node, baseSize: 30 + random() * 25 });
}

function draw(object) {
  const x = object.homeX + object.x - object.size / 2;
  const y = object.homeY + object.y - object.size / 2;
  object.node.style.transform = `translate(${x}px,${y}px)`;
}

function layout() {
  const w = hero.clientWidth;
  const h = hero.clientHeight;
  const scale = Math.max(0, Math.min(1, (w - 28) / 600, (h - 120) / 540));
  const maxSize = Math.max(...objects.map(object => object.baseSize));
  let step = Math.ceil(maxSize * scale) + 8;
  let positions;
  do {
    positions = [];
    seed = 781;
    for (let y = 96 + step / 2; y < h - 40; y += step) {
      for (let x = step / 2 + 12; x < w - step / 2 - 12; x += step) {
        positions.push({ x, y, rank: random() });
      }
    }
    if (positions.length >= objects.length || step === 8) break;
    step--;
  } while (true);

  const score = p => (p.x > w * .18 && p.x < w * .82 && p.y > h * .24 && p.y < h * .73 ? 2 : 0) + p.rank;
  positions.sort((a, b) => score(a) - score(b));
  neighbors = [];
  objects.forEach((object, index) => {
    const position = positions[index];
    object.node.hidden = !position;
    object.node.style.display = position ? '' : 'none';
    if (!position) return;
    object.size = object.baseSize * Math.min(scale, (step - gap) / maxSize);
    object.node.style.width = object.node.style.height = object.size + 'px';
    object.homeX = position.x;
    object.homeY = position.y;
    object.node.dataset.homeX = position.x;
    object.node.dataset.homeY = position.y;
    object.x = object.y = 0;
    draw(object);
  });

  const visible = objects.filter(object => !object.node.hidden);
  for (const [index, a] of visible.entries()) {
    for (let i = index + 1; i < visible.length; i++) {
      const b = visible[i];
      const dx = b.homeX - a.homeX;
      const dy = b.homeY - a.homeY;
      const horizontal = Math.abs(dx) >= Math.abs(dy);
      const distance = horizontal ? dx : dy;
      const clearance = Math.abs(distance) - (a.size + b.size) / 2 - gap;
      if (clearance < 50) {
        neighbors.push({ a, b, axis: horizontal ? 'targetX' : 'targetY', sign: Math.sign(distance), clearance });
      }
    }
  }
  schedule();
}

function animate() {
  frame = 0;
  const bounds = hero.getBoundingClientRect();
  const area = anchor.getBoundingClientRect();
  const centerX = area.left - bounds.left + area.width / 2;
  const centerY = area.top - bounds.top + area.height / 2;
  const dx = pointer ? pointer.x - centerX : 0;
  const dy = pointer ? pointer.y - centerY : 0;
  const gathering = Boolean(pointer && Math.abs(dx) <= area.width / 2 && Math.abs(dy) <= area.height / 2);
  hero.classList.toggle('is-gathering', gathering);

  const distance = Math.hypot(
    Math.max(0, Math.abs(dx) - area.width / 2),
    Math.max(0, Math.abs(dy) - area.height / 2)
  );
  const pull = pointer ? Math.max(0, 1 - distance / 40) : 0;
  const buttonTargetX = Math.max(-14, Math.min(14, dx * .22)) * pull;
  const buttonTargetY = Math.max(-10, Math.min(10, dy * .22)) * pull;
  let moving = false;
  function ease(current, target, threshold = .02) {
    const delta = target - current;
    if (Math.abs(delta) <= threshold) return target;
    moving = true;
    return current + delta * .18;
  }

  buttonX = ease(buttonX, buttonTargetX);
  buttonY = ease(buttonY, buttonTargetY);
  button.style.transform = `translate(${buttonX}px, ${buttonY}px)`;

  // Compress the existing layout around the moving button while preserving its spacing.
  const targetScale = Math.min(.42, 340 / container.clientWidth, 240 / container.clientHeight);
  clusterScale = ease(clusterScale, gathering ? targetScale : 1, .0001);
  clusterX = ease(clusterX, gathering ? centerX + buttonX - container.clientWidth / 2 : 0);
  clusterY = ease(clusterY, gathering ? centerY + buttonY - container.clientHeight / 2 : 0);
  container.style.transform = `translate(${clusterX}px, ${clusterY}px) scale(${clusterScale})`;
  for (const object of objects) {
    if (object.node.hidden) continue;
    const dx = pointer && !gathering ? pointer.x - object.homeX : 0;
    const dy = pointer && !gathering ? pointer.y - object.homeY : 0;
    const pull = .9 * Math.max(0, 1 - Math.hypot(dx, dy) / radius);
    object.targetX = dx * pull;
    object.targetY = dy * pull;
  }

  // Scale the targets together so each pair keeps its original separating axis.
  let strength = 1;
  for (const { a, b, axis, sign, clearance } of neighbors) {
    const closing = sign * (a[axis] - b[axis]);
    if (closing > clearance) strength = Math.min(strength, Math.max(0, clearance / closing));
  }

  const objectsMoving = objects.some(object => !object.node.hidden && Math.hypot(
    object.targetX * strength - object.x, object.targetY * strength - object.y
  ) > .02);
  const step = objectsMoving ? .18 : 1;
  for (const object of objects) {
    if (object.node.hidden) continue;
    object.x += (object.targetX * strength - object.x) * step;
    object.y += (object.targetY * strength - object.y) * step;
    draw(object);
  }
  moving ||= objectsMoving;
  if (moving) schedule();
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(animate);
}

function release() {
  pointer = null;
  schedule();
}

hero.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
  const bounds = hero.getBoundingClientRect();
  pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  schedule();
});
hero.addEventListener('pointerleave', release);
hero.addEventListener('pointercancel', release);
window.addEventListener('blur', release);
window.addEventListener('resize', layout);
layout();

const dialog=document.querySelector('#about-dialog');document.querySelector('#about').onclick=()=>dialog.showModal();document.querySelector('#close').onclick=()=>dialog.close();document.querySelector('#reset').onclick=layout;
