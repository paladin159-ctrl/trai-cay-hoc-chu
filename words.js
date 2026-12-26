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
const LINES = { hello: 'Bé ơi, quẹt tay để chém trái cây nhé!', good1: 'Bé giỏi quá!', good2: 'Hay quá!', good3: 'Tuyệt vời!' };
