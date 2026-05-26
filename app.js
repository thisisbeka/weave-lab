'use strict';

const byId = id => document.getElementById(id);
const grid = byId('grid');
const size = byId('size');
const presets = document.querySelectorAll('[data-kind]');
const historyStack = [];
let state = { cells: Weave.preset('diamond', 8), kind: 'diamond' };
let sample;

function paint() {
  const warp = byId('warp').value, weft = byId('weft').value;
  grid.style.setProperty('--warp', warp);
  grid.style.setProperty('--weft', weft);
  sample = Weave.svg(state.cells, warp, weft, Number(byId('repeats').value));
  byId('sample').innerHTML = sample;
  const info = Weave.inspect(state.cells);
  const longest = info.loose ? 'Нитей без переплетения — ' + info.loose :
    'Максимальное перекрытие — ' + info.longest;
  byId('report').textContent = 'Основа сверху в ' + info.warpPercent + '% ячеек · ' + longest;
}

function draw() {
  const n = state.cells.length;
  size.value = String(n);
  byId('undo').disabled = !historyStack.length;
  presets.forEach(button => button.setAttribute('aria-pressed', button.dataset.kind === state.kind));
  grid.style.gridTemplateColumns = 'repeat(' + n + ', 1fr)';
  if (grid.childElementCount !== n * n) {
    grid.replaceChildren();
    for (let i = 0; i < n * n; i++) {
      const button = document.createElement('button');
      const x = i % n, y = Math.floor(i / n);
      button.setAttribute('aria-label', 'Строка ' + (y + 1) + ', столбец ' + (x + 1) + ', основа сверху');
      button.onclick = () => {
        const copy = state.cells.map(row => row.slice());
        copy[y][x] = !copy[y][x];
        replace(copy);
      };
      button.onkeydown = event => {
        const offset = {ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n}[event.key];
        if (offset) {
          event.preventDefault();
          grid.children[(i + offset + n * n) % (n * n)].focus();
        }
      };
      grid.append(button);
    }
  }
  state.cells.flat().forEach((value, i) => grid.children[i].setAttribute('aria-pressed', value));
  paint();
}

function replace(cells, kind = null) {
  historyStack.push(state);
  if (historyStack.length > 100) historyStack.shift();
  state = { cells, kind };
  draw();
}

for (const n of Weave.sizes) size.add(new Option(n + ' × ' + n, n));
function choose(kind) {
  replace(Weave.preset(kind, Number(size.value)), kind);
}
size.onchange = () => choose(state.kind || 'plain');
presets.forEach(button => button.onclick = () => choose(button.dataset.kind));
byId('invert').onclick = () => replace(Weave.invert(state.cells));
byId('transpose').onclick = () => replace(Weave.transpose(state.cells));
byId('undo').onclick = () => {
  if (historyStack.length) {
    state = historyStack.pop();
    draw();
  }
};
for (const id of ['warp', 'weft', 'repeats']) byId(id).oninput = paint;
byId('save').onclick = () => {
  const link = document.createElement('a');
  link.download = 'weave-' + state.cells.length + 'x' + state.cells.length + '.svg';
  link.href = URL.createObjectURL(new Blob([sample], {type: 'image/svg+xml'}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
};
draw();
