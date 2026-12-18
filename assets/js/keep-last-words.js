// 文の最後が「す。」「い。」のように 1〜2 文字だけ次の行に落ちないように、
// 段落の最後のひとかたまりの言葉（句読点を除いて 4 文字以上）を切らずに次の行へ送る。
// 言葉の切れ目はブラウザの日本語の区切り（Intl.Segmenter）で決める。使えないブラウザでは何もしない。
(function () {
  if (!window.Intl || typeof Intl.Segmenter !== 'function') return;
  var seg = new Intl.Segmenter('ja', { granularity: 'word' });
  var MIN = 4;   // 最後の行に残す文字数（句読点を除く）
  var MAX = 16;  // これより長くなる時は送らない（行の右が大きく空かないように）
  var PUNCT = /^[\s。、，．・！？!?」』）)\]】〕〉》"”’…ー〜]+$/;
  var HIRA = /[\u3041-\u309F]/, OPEN = /[「『（(【〔“]/;
  var CONTENT = /[\u4E00-\u9FFF\u3005\u30A0-\u30FF\uFF21-\uFF3A\uFF41-\uFF5A\uFF10-\uFF19A-Za-z0-9「『（(【〔“]/;
  // 言葉のまとまりの頭か：前が助詞・言い切り（を・に・は・た・る など）か句読点・空白で、
  // 自分が漢字・カタカナ・英数字・かっこの始まり。「取り組む」の「り」のような送りがなの後ろは頭にしない
  var JOINT = /[をにはがでとのへもやばてねかよたるいくすうなだ]/;
  var STRONG = /[をにはがでとへも]/;   // この後ろなら、ひらがなから始まる言葉も頭にしてよい
  function isHead(ch, prev, next) {
    if (OPEN.test(ch)) return true;
    var afterJoint = JOINT.test(prev) || PUNCT.test(prev);
    if (CONTENT.test(ch)) return afterJoint;
    if (/[ごお]/.test(ch) && CONTENT.test(next)) return afterJoint;          // ご覧・お知らせ
    return HIRA.test(ch) && STRONG.test(prev) && !STRONG.test(ch) && ch !== 'の';  // 〜で｜じっくり
  }

  function wrapTail(el) {
    if (el.getAttribute('data-kept') === '1') return;
    el.setAttribute('data-kept', '1');
    // こちらで言葉の切れ目を決めた文（<wbr> 入り・keep-all）は、そのまま
    if (el.querySelector('wbr') || getComputedStyle(el).wordBreak === 'keep-all') return;

    // flex・grid の箱は、中の文字を 1 つの箱にまとめてから扱う（並びが崩れないように）
    var disp = getComputedStyle(el).display;
    var host = el;
    if (/flex|grid/.test(disp)) {
      if (!el.firstChild || el.children.length > el.querySelectorAll('wbr').length) return;
      host = document.createElement('span');
      while (el.firstChild) host.appendChild(el.firstChild);
      el.appendChild(host);
    }

    var last = host.lastChild;
    while (last && last.nodeType === 3 && !last.data.trim()) last = last.previousSibling;
    if (!last || last.nodeType !== 3) return;

    var text = last.data.replace(/\s+$/, '');
    // 送る長さは、その欄の 1 行の半分まで（細い欄で枠からはみ出さないように）
    var cs = getComputedStyle(el);
    var perLine = el.clientWidth / (parseFloat(cs.fontSize) || 16);
    var maxLen = Math.min(MAX, Math.floor(perLine * 0.5));
    if (maxLen < MIN + 1) return;
    var parts = Array.from(seg.segment(text));
    // 後ろから言葉の切れ目をたどり、4 文字以上になった所から、言葉のまとまりの頭
    // （助詞などのひらがな・句読点・空白のすぐ後ろで、漢字・カタカナ・英数字・かっこから始まる所）を探す。
    // 12 文字までに見つからなければ送らない（言葉の途中で切るよりまし）。
    var letters = 0, start = -1;
    for (var i = parts.length - 1; i >= 0; i--) {
      var s = parts[i].segment;
      if (!PUNCT.test(s)) letters += s.length;
      var at = parts[i].index;
      if (letters > 12 || text.length - at > maxLen) break;
      if (letters < MIN || at === 0) continue;
      if (isHead(text.charAt(at), text.charAt(at - 1), text.charAt(at + 1))) { start = at; break; }
    }
    if (start <= 0) return;
    var span = document.createElement('span');
    span.className = 'nw';
    span.textContent = text.slice(start);
    last.data = text.slice(0, start);
    last.parentNode.insertBefore(span, last.nextSibling);
  }

  function keepLastWords(root) {
    var els = (root || document).querySelectorAll('main p, main li, main dd, main summary, main figcaption');
    for (var i = 0; i < els.length; i++) wrapTail(els[i]);
  }

  window.keepLastWords = keepLastWords;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { keepLastWords(); });
  } else {
    keepLastWords();
  }
})();
