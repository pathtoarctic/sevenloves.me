// 낮·밤: 고른 적이 없으면 기기 설정(어두운 화면)을 따른다. 그리기 전에 정해야 낮 화면이 번쩍이지 않는다
(function () {
  var t = null;
  try { t = JSON.parse(localStorage.getItem('gf-theme')); } catch (e) { /* 사생활 보호 모드 */ }
  if (t !== 'night' && t !== 'day') t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
  document.documentElement.dataset.theme = t;
  var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === 'night' ? '#1b1e20' : '#dfe1e1';
})();
