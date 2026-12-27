'use strict';
/* Danh sách chữ và số. [chữ hiện ra, tên file giọng, câu máy đọc]
   Đổi cách đọc (ví dụ "bờ" thành "bê") thì sửa cột cuối rồi chạy lại tools/make-voices.mjs */
const LETTERS = [
  ['a', 'a', 'a'], ['ă', 'aw', 'á'], ['â', 'aa', 'ớ'], ['b', 'b', 'bờ'], ['c', 'c', 'cờ'], ['d', 'd', 'dờ'], ['đ', 'dd', 'đờ'],
  ['e', 'e', 'e'], ['ê', 'ee', 'ê'], ['g', 'g', 'gờ'], ['h', 'h', 'hờ'], ['i', 'i', 'i'], ['k', 'k', 'ca'], ['l', 'l', 'lờ'],
  ['m', 'm', 'mờ'], ['n', 'n', 'nờ'], ['o', 'o', 'o'], ['ô', 'oo', 'ô'], ['ơ', 'ow', 'ơ'], ['p', 'p', 'pờ'], ['q', 'q', 'quờ'],
  ['r', 'r', 'rờ'], ['s', 's', 'sờ'], ['t', 't', 'tờ'], ['u', 'u', 'u'], ['ư', 'uw', 'ư'], ['v', 'v', 'vờ'], ['x', 'x', 'xờ'], ['y', 'y', 'i dài'],
];
const NUMBERS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'].map((w, i) => [String(i), 'n' + i, w]);
const LINES = { hello: 'Bé ơi, quẹt tay để chém trái cây nhé!', good1: 'Bé giỏi quá!', good2: 'Hay quá!', good3: 'Tuyệt vời!', good4: 'Đúng rồi, bé giỏi quá!', good5: 'Bé đọc đúng rồi!',
  turn: 'Đến lượt bé đọc nhé!', again: 'Gần đúng rồi, bé đọc lại nhé!', fine: 'Không sao, mình chém quả khác nhé!' };

/* Nghe bé đọc: tên file giọng -> các tiếng được tính là đúng. Tính cả cách đọc tên chữ (bê, xê), đọc thiếu dấu (bơ, cơ)
   và các âm đọc giống nhau (s – x, d – gi). Tiếng phải có trong bộ nghe: kiểm tra bằng node tools/vocab.mjs */
const HEAR = {
  a: ['a', 'à', 'ạ'], aw: ['á'], aa: ['ớ', 'ớt'], b: ['bờ', 'bơ', 'bê'], c: ['cờ', 'cơ', 'xê'], d: ['giờ', 'dơ', 'dê', 'rờ'], dd: ['đờ', 'đơ', 'đê'],
  e: ['e', 'è'], ee: ['ê', 'ề'], g: ['gờ', 'ghê'], h: ['hờ', 'hơ', 'hát'], i: ['i', 'ì', 'y'], k: ['ca', 'cà', 'ka'], l: ['lờ', 'lơ'],
  m: ['mờ', 'mơ', 'em'], n: ['nơ', 'nợ', 'nở', 'en'], o: ['o', 'ò'], oo: ['ô', 'ồ'], ow: ['ơ', 'ờ'], p: ['pờ', 'bờ', 'phờ'], q: ['quờ', 'cu', 'quy', 'quơ'],
  r: ['rờ', 'rơ', 'giờ', 'gờ'], s: ['sờ', 'sơ', 'xơ'], t: ['tờ', 'tơ', 'tê'], u: ['u', 'ù'], uw: ['ư', 'ừ'], v: ['vờ', 'vơ', 'vê'], x: ['sờ', 'sơ', 'xơ'], y: ['dài', 'i', 'y'],
  n0: ['không'], n1: ['một'], n2: ['hai'], n3: ['ba'], n4: ['bốn'], n5: ['năm'], n6: ['sáu'], n7: ['bảy', 'bẩy'], n8: ['tám'], n9: ['chín'],
};
/* Các chữ có âm quá giống nhau, máy khó phân biệt giọng bé nhỏ: khi hỏi chữ này thì không bắt bẻ sang chữ kia.
   Muốn chấm kỹ hơn thì bớt nhóm ở đây, rồi đo lại bằng tools/bench.mjs */
const ALIKE = [
  ['b', 'p', 'm', 'v'], ['p', 't', 'c'], ['d', 'r', 'g', 'v', 's', 'x'], ['dd', 'n', 'l', 'd', 'g'], ['c', 'k', 't'], ['q', 'u', 'c'],
  ['a', 'aw', 'k', 'n3', 'o'], ['aa', 'ow'], ['ow', 'uw', 'oo', 'c', 't', 'b'], ['uw', 't', 'u'], ['u', 'oo', 'q'], ['o', 'oo'], ['e', 'ee'], ['ee', 'i', 'g', 't'], ['i', 'u', 'y'],
  ['n0', 'h'], ['n1', 'm'], ['n7', 'b', 'i', 'n'], ['n5', 'n8'], ['e', 'm', 'n'], ['ow', 's', 'h'], ['aa', 'b'], ['p', 'b', 'n3'], ['ee', 'dd'], ['e', 't'], ['a', 'ow'], ['a', 'oo'], ['o', 'ow'], ['p', 'ow'], ['n2', 'h'],
];
// Các tiếng máy được chọn khi hỏi chữ k
const choices = (k) => { const near = ALIKE.filter((g) => g.includes(k)).flat(), drop = new Set(near.filter((x) => x !== k).flatMap((x) => HEAR[x])); return [...new Set([...HEAR[k], ...Object.values(HEAR).flat().filter((w) => !drop.has(w))]), '[unk]']; };