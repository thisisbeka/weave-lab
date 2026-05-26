'use strict';

// Rows represent weft picks. A true cell means the warp passes over the weft.
const Weave = (() => {
  const sizes = [4, 6, 8, 10, 12];
  const presets = {
    plain: (x, y) => (x + y) % 2 === 0,
    twill: (x, y, n) => (x - y + n) % n < 2,
    basket: (x, y) => (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0,
    diamond: (x, y, n) => {
      const d = Math.abs(x - n / 2) + Math.abs(y - n / 2);
      return d % 4 < 2;
    }
  };

  function validate(grid) {
    if (!Array.isArray(grid) || !sizes.includes(grid.length) ||
        grid.some(row => !Array.isArray(row) || row.length !== grid.length ||
          row.some(cell => typeof cell !== 'boolean'))) {
      throw new TypeError('Некорректная матрица переплетения');
    }
    return grid.length;
  }

  function preset(kind, n) {
    if (!sizes.includes(n) || !Object.hasOwn(presets, kind)) {
      throw new RangeError('Проверьте размер и тип узора');
    }
    return Array.from({ length: n }, (_, y) =>
      Array.from({ length: n }, (_, x) => presets[kind](x, y, n)));
  }

  function transpose(grid) {
    validate(grid);
    return grid.map((row, y) => row.map((_, x) => grid[x][y]));
  }

  function invert(grid) {
    validate(grid);
    return grid.map(row => row.map(cell => !cell));
  }

  // A run of identical crossings may continue across a repeat boundary.
  function longestRun(line) {
    let run = 0, best = 0, previous;
    for (const value of [...line, ...line]) {
      run = value === previous ? run + 1 : 1;
      previous = value;
      best = Math.max(best, run);
      if (best === line.length) return Infinity;
    }
    return best;
  }

  function inspect(grid) {
    const n = validate(grid);
    const runs = [...grid, ...transpose(grid)].map(longestRun);
    return {
      warpPercent: Math.round(grid.flat().filter(Boolean).length * 100 / (n * n)),
      longest: Math.max(...runs),
      loose: runs.filter(value => !Number.isFinite(value)).length
    };
  }

  function svg(grid, warp, weft, repeats) {
    const n = validate(grid);
    if (![warp, weft].every(c => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c))) {
      throw new TypeError('Укажите цвет вида #123abc');
    }
    if (!Number.isInteger(repeats) || repeats < 1 || repeats > 12) {
      throw new RangeError('Число повторов от 1 до 12');
    }
    const tile = n * 16;
    const side = tile * repeats;
    const cells = grid.flatMap((row, y) => row.map((up, x) =>
      '<g transform="translate(' + (x * 16) + ' ' + (y * 16) + ')' +
      (up ? '' : ' rotate(90 8 8)') + '">' +
      '<rect width="16" height="16" fill="' + (up ? weft : warp) + '"/>' +
      '<rect x="0.5" width="15" height="16" fill="' + (up ? warp : weft) + '"/>' +
      '<rect width="16" height="16" fill="url(#sheen)"/>' +
      '<path d="M4 0v16M8 0v16M12 0v16" stroke="white" opacity=".13"/></g>'
    )).join('\n');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + side + '" height="' + side +
      '" viewBox="0 0 ' + side + ' ' + side + '" role="img">' +
      '<title>Раппорт ' + n + ' × ' + n + ', повторов по стороне ' + repeats + '</title>' +
      '<defs><linearGradient id="sheen">' +
      '<stop stop-color="#15100b" stop-opacity=".44"/>' +
      '<stop offset=".34" stop-color="#fff" stop-opacity=".12"/>' +
      '<stop offset=".68" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset="1" stop-color="#15100b" stop-opacity=".37"/></linearGradient>' +
      '<pattern id="weave" patternUnits="userSpaceOnUse" width="' + tile +
      '" height="' + tile + '">' + cells + '</pattern></defs>' +
      '<rect width="100%" height="100%" fill="url(#weave)"/></svg>';
  }

  return { sizes, preset, transpose, invert, inspect, svg };
})();
if (typeof module !== 'undefined') module.exports = Weave;
