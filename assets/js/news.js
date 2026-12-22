// お知らせ欄レンダリング（news.html 専用）。news.json を掲載開始日/終了日で振り分ける。
// 終了日を過ぎたものは自動で「過去のお知らせ」に落とす。外部ライブラリ不使用。
(function () {
  var currentEl = document.getElementById('news-current');
  var pastDetails = document.getElementById('news-past');
  var pastList = document.getElementById('news-past-list');
  var emptyMsg = document.getElementById('news-empty');
  if (!currentEl) return;

  function formatDate(s) {
    var p = s.split('-');
    return p[0] + '年' + parseInt(p[1], 10) + '月' + parseInt(p[2], 10) + '日';
  }

  // 添付（写真・パンフレット）は投稿フォームが Vercel Blob の置き場（news/）に置いたものだけを出す（2026-12-21〜）
  // 置き場はハートの Vercel の heartspot-news（2026-12-22 に伎海個人の置き場から替えた）。置き場を作り直したらここも直す
  var FILE_RE = /^https:\/\/8jdbmbymp8yxnzht\.public\.blob\.vercel-storage\.com\/news\/[A-Za-z0-9-]+\.(jpg|png|pdf)$/;
  function files(list) {
    return (Array.isArray(list) ? list : []).filter(function (p) { return typeof p === 'string' && FILE_RE.test(p); });
  }

  function linkTo(src) {
    var a = document.createElement('a');
    a.href = src;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }

  function image(src, alt) {
    var img = document.createElement('img');
    img.src = src;
    img.alt = alt;
    img.loading = 'lazy';
    img.decoding = 'async';
    return img;
  }

  function renderItem(it) {
    var li = document.createElement('li');
    li.className = 'news-item';

    var date = document.createElement('p');
    date.className = 'news-item__date';
    date.textContent = formatDate(it.start);
    li.appendChild(date);

    var title = document.createElement('p');
    title.className = 'news-item__title';
    title.textContent = it.title;
    li.appendChild(title);

    if (it.body) {
      var body = document.createElement('p');
      body.className = 'news-item__body';
      body.textContent = it.body;
      li.appendChild(body);
    }

    // 写真: 並べて出す。押すと大きく開く
    var photos = files(it.photos);
    if (photos.length) {
      var gal = document.createElement('div');
      gal.className = 'news-item__photos';
      photos.forEach(function (src, i) {
        var a = linkTo(src);
        a.appendChild(image(src, it.title + 'の写真' + (photos.length > 1 ? (i + 1) : '')));
        gal.appendChild(a);
      });
      li.appendChild(gal);
    }

    // パンフレット・チラシ: 画像はそのまま見せ、PDF はボタンで開く
    var pamph = files(it.pamphlet);
    if (pamph.length) {
      var box = document.createElement('div');
      box.className = 'news-item__files';
      var pdfCount = pamph.filter(function (p) { return /\.pdf$/.test(p); }).length;
      var pdfNo = 0;
      pamph.forEach(function (src) {
        var a = linkTo(src);
        if (/\.pdf$/.test(src)) {
          pdfNo++;
          a.className = 'btn btn--outline news-item__pdf';
          a.textContent = 'パンフレット' + (pdfCount > 1 ? pdfNo : '') + 'を見る（PDF）';
        } else {
          a.className = 'news-item__flyer';
          a.appendChild(image(src, it.title + 'のチラシ'));
        }
        box.appendChild(a);
      });
      li.appendChild(box);
    }
    return li;
  }

  // ?t= は1分刻みのキャッシュ回避。職員が投稿フォームから更新した内容が
  // GitHub Pages のCDNキャッシュ（既定10分）で最大10分見えない問題を防ぐ。
  // 1分単位なので同一分内のアクセスはキャッシュが効き、負荷は増えない。
  fetch('news.json?t=' + Math.floor(Date.now() / 60000))
    .then(function (r) {
      if (!r.ok) throw new Error('news.json HTTP ' + r.status);
      return r.json();
    })
    .then(function (items) {
      var today = new Date();
      today.setHours(0, 0, 0, 0);

      var current = [];
      var past = [];

      items.forEach(function (it) {
        var start = new Date(it.start + 'T00:00:00');
        var end = new Date(it.end + 'T00:00:00');
        if (today < start) return; // 掲載開始日前はまだ出さない
        if (today > end) {
          past.push(it);
        } else {
          current.push(it);
        }
      });

      current.sort(function (a, b) { return new Date(b.start) - new Date(a.start); });
      past.sort(function (a, b) { return new Date(b.end) - new Date(a.end); });

      if (current.length === 0) {
        emptyMsg.hidden = false;
      } else {
        current.forEach(function (it) { currentEl.appendChild(renderItem(it)); });
      }

      if (past.length > 0 && pastDetails && pastList) {
        past.forEach(function (it) { pastList.appendChild(renderItem(it)); });
        pastDetails.hidden = false;
      }
      // 文の最後の 1〜2 文字だけが次の行に落ちないように（keep-last-words.js）
      if (window.keepLastWords) window.keepLastWords();
    })
    .catch(function (err) {
      if (emptyMsg) {
        emptyMsg.hidden = false;
        emptyMsg.textContent = 'お知らせを読み込めませんでした。しばらくしてから再度お試しください。';
      }
      console.error('news.json load failed:', err);
    });
})();
