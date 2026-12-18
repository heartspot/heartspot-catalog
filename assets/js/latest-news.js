// トップの「お知らせ」の箱の説明の行に、いちばん新しいお知らせの日付と見出しを出す。
// 振り分けは news.js と同じ（掲載開始日〜終了日のものを、開始日の新しい順）。
// 出せる物が無い・読めない時は、HTML に書いてある文のまま。
(function () {
  var line = document.getElementById('latest-news-line');
  if (!line) return;

  fetch('news.json?t=' + Math.floor(Date.now() / 60000))
    .then(function (r) {
      if (!r.ok) throw new Error('news.json HTTP ' + r.status);
      return r.json();
    })
    .then(function (items) {
      var today = new Date();
      today.setHours(0, 0, 0, 0);
      var current = items.filter(function (it) {
        return today >= new Date(it.start + 'T00:00:00') && today <= new Date(it.end + 'T00:00:00');
      });
      if (current.length === 0) return;
      current.sort(function (a, b) { return new Date(b.start) - new Date(a.start); });
      var p = current[0].start.split('-');
      var label = document.createElement('span');
      label.className = 'entry-card__latest-label';
      label.textContent = '最新のお知らせ　' + p[0] + '年' + parseInt(p[1], 10) + '月' + parseInt(p[2], 10) + '日';
      var title = document.createElement('span');
      title.className = 'entry-card__latest-title';
      title.textContent = current[0].title;
      line.textContent = '';
      line.appendChild(label);
      line.appendChild(title);
    })
    .catch(function () {});
})();
