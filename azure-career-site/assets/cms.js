/* ハイメリット エグゼクティブ — microCMS 連携
 * assets/cms-config.js の serviceDomain と apiKey が入っている時だけ動きます。
 * 空のときや取得に失敗したときは、HTMLに書かれている内容をそのまま表示します。
 */
(function () {
  var cfg = window.HM_CMS || {};
  var ready = !!(cfg.serviceDomain && cfg.apiKey);

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function br(v) { return esc(v).replace(/\r?\n/g, '<br>'); }
  function yen(n) { return n == null || n === '' ? '' : Number(n).toLocaleString('ja-JP'); }
  function sel(v) { return Array.isArray(v) ? v[0] : v; }
  function date(v) {
    if (!v) return '';
    var d = new Date(v);
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }
  function get(endpoint, query) {
    var url = 'https://' + cfg.serviceDomain + '.microcms.io/api/v1/' + endpoint + (query ? '?' + query : '');
    return fetch(url, { headers: { 'X-MICROCMS-API-KEY': cfg.apiKey } }).then(function (r) {
      if (!r.ok) throw new Error(endpoint + ' ' + r.status);
      return r.json();
    });
  }
  function fill(selector, html) {
    var el = document.querySelector(selector);
    if (el && html) el.innerHTML = html;
    return el;
  }
  function safe(p) { return p.catch(function (e) { if (window.console) console.warn('[cms]', e.message); }); }

  /* ---- 実績の数字（stats：オブジェクト形式） ---- */
  function stats() {
    if (!document.querySelector('[data-cms="stats"]')) return;
    return safe(get('stats').then(function (d) {
      var html = '';
      for (var i = 1; i <= 4; i++) {
        if (!d['label' + i]) continue;
        html += '<div><small>' + esc(d['label' + i]) + '</small><b class="num">' + esc(d['value' + i]) + '<span>' + esc(d['unit' + i]) + '</span></b></div>';
      }
      fill('[data-cms="stats"] .wrap', html);
      var note = document.querySelector('[data-cms="stats-note"]');
      if (note) { note.textContent = d.note || ''; note.style.display = d.note ? '' : 'none'; }
    }));
  }

  /* ---- 注目の求人（jobs） ---- */
  function jobs() {
    if (!document.querySelector('[data-cms="jobs"]')) return;
    return safe(get('jobs', 'limit=12&orders=-publishedAt').then(function (d) {
      var html = (d.contents || []).map(function (j) {
        var href = j.link ? esc(j.link) : 'job.html?id=' + encodeURIComponent(j.id);
        var range = yen(j.salaryMin) + (j.salaryMax ? '〜' + yen(j.salaryMax) : '〜');
        return '<a class="job" href="' + href + '" data-min="' + esc(j.salaryMin || 0) + '" data-type="' + esc(sel(j.employmentType) || '') + '"><div class="lbls">' +
          (j.category ? '<span class="lbl">' + esc(j.category) + '</span>' : '') +
          (j.confidential ? '<span class="lbl hide">非公開</span>' : '') +
          '</div><h3>' + esc(j.title) + '</h3><p class="co">' + esc(j.company) + '</p><dl><dt>年収</dt><dd><b>' + range +
          '</b>万円</dd><dt>勤務地</dt><dd>' + esc(j.location) + '</dd></dl><span class="more">詳細を見る ›</span></a>';
      }).join('');
      if (fill('[data-cms="jobs"]', html) && html) { var jn = document.querySelector('[data-cms="jobs-note"]'); if (jn) jn.style.display = 'none'; }
      var on = document.querySelector('.tabs button.on');
      if (on && on.dataset.t !== 'all') on.click();
    }));
  }

  /* ---- 職種から探す／経営者からの期待で探す（search_items） ---- */
  function searchItems() {
    if (!document.querySelector('[data-cms="cats"]') && !document.querySelector('[data-cms="exps"]')) return;
    return safe(get('search_items', 'limit=100').then(function (d) {
      var list = d.contents || [];
      var cats = list.filter(function (x) { return sel(x.group) === '職種から探す'; });
      var exps = list.filter(function (x) { return sel(x.group) === '経営者からの期待で探す'; });
      fill('[data-cms="cats"]', cats.map(function (c) {
        return '<a class="cat" href="' + esc(c.link || '#') + '">' + esc(c.title) + '<span>' + yen(c.count) + '件 ›</span></a>';
      }).join(''));
      fill('[data-cms="exps"]', exps.map(function (e) {
        return '<a class="exp" href="' + esc(e.link || '#') + '"><p class="q">' + br(e.title) + '</p>' +
          (e.theme ? '<p class="t">' + esc(e.theme) + '</p>' : '') + '<p class="r">' + esc(e.roles) + '</p><span>' + yen(e.count) + '件 ›</span></a>';
      }).join(''));
    }));
  }

  /* ---- 転職成功者の声（voices） ---- */
  function voices() {
    if (!document.querySelector('[data-cms="voices"]')) return;
    return safe(get('voices', 'limit=6').then(function (d) {
      var html = (d.contents || []).map(function (v) {
        return '<div class="voice"><div class="who"><div class="av">' + esc(v.initials) + '</div><p><b>' + esc(v.initials) + 'さん' +
          (v.age ? '（' + esc(v.age) + '歳）' : '') + '</b>' + esc(v.before) + '<br>→ ' + esc(v.after) + '</p></div>' +
          (v.incomeBefore ? '<div class="income"><b class="num">' + yen(v.incomeBefore) + '</b>万円 → <b class="num up">' + yen(v.incomeAfter) + '</b>万円</div>' : '') +
          '<h3>' + esc(v.headline) + '</h3><p>' + br(v.body) + '</p></div>';
      }).join('');
      if (fill('[data-cms="voices"]', html)) {
        var note = document.querySelector('[data-cms="voices-note"]');
        if (note && html) note.style.display = 'none';
      }
    }));
  }

  /* ---- メンバー紹介（members） ---- */
  function members() {
    if (!document.querySelector('[data-cms="members"]')) return;
    return safe(get('members', 'limit=50').then(function (d) {
      var html = (d.contents || []).map(function (m) {
        var lis = String(m.bio || '').split(/\r?\n/).filter(function (s) { return s.trim(); })
          .map(function (s) { return '<li>' + esc(s.trim()) + '</li>'; }).join('');
        return '<div class="mem"><div><div class="role">' + esc(m.role) + '</div><h3>' + esc(m.name) +
          (m.nameEn ? '<span>' + esc(m.nameEn) + '</span>' : '') + '</h3><ul>' + lis + '</ul></div></div>';
      }).join('');
      fill('[data-cms="members"]', html);
    }));
  }

  /* ---- お知らせ（news） ---- */
  function newsRow(n) {
    return '<a class="news-row" href="news.html#' + esc(n.id) + '"><time>' + date(n.date || n.publishedAt) + '</time>' +
      (sel(n.category) ? '<span class="news-cat">' + esc(sel(n.category)) + '</span>' : '') + '<span class="news-ttl">' + esc(n.title) + '</span></a>';
  }
  function newsLatest() {
    if (!document.querySelector('[data-cms="news-latest"]')) return;
    return safe(get('news', 'limit=3&orders=-date&fields=id,title,date,category,publishedAt').then(function (d) {
      if ((d.contents || []).length) fill('[data-cms="news-latest"]', d.contents.map(newsRow).join(''));
    }));
  }
  function newsPage() {
    var list = document.querySelector('[data-cms="news-list"]');
    var detail = document.querySelector('[data-cms="news-detail"]');
    if (!list || !detail) return;
    function show() {
      var id = new URLSearchParams(location.search).get('id') || location.hash.replace('#', '');
      if (id) {
        safe(get('news/' + encodeURIComponent(id)).then(function (n) {
          detail.innerHTML = '<time>' + date(n.date || n.publishedAt) + '</time>' +
            (sel(n.category) ? '<span class="news-cat">' + esc(sel(n.category)) + '</span>' : '') +
            '<h2>' + esc(n.title) + '</h2><div class="news-body">' + (n.body || '') + '</div>' +
            '<p class="news-back"><a href="news.html">‹ お知らせ一覧へ戻る</a></p>';
          detail.style.display = ''; list.style.display = 'none';
          window.scrollTo(0, 0);
        }));
      } else {
        detail.style.display = 'none'; list.style.display = '';
        safe(get('news', 'limit=50&orders=-date&fields=id,title,date,category,publishedAt').then(function (d) {
          if ((d.contents || []).length) list.innerHTML = d.contents.map(newsRow).join('');
        }));
      }
    }
    window.addEventListener('hashchange', show);
    show();
  }


  /* ---- 求人詳細（job.html?id=...）＋ Google しごと検索向けの構造化データ ---- */
  var PREFS = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
  var EMP = { '正社員': 'FULL_TIME', '契約社員': 'CONTRACTOR', '業務委託': 'CONTRACTOR', '顧問': 'CONTRACTOR' };
  function jobDetail() {
    var el = document.querySelector('[data-cms="job-detail"]');
    if (!el) return;
    var id = new URLSearchParams(location.search).get('id');
    if (!id || el.getAttribute('data-static')) return;
    return safe(get('jobs/' + encodeURIComponent(id)).then(function (j) {
      var range = yen(j.salaryMin) + (j.salaryMax ? '〜' + yen(j.salaryMax) : '〜') + '万円';
      var emp = sel(j.employmentType) || '';
      el.innerHTML = '<div class="lbls">' + (j.category ? '<span class="lbl">' + esc(j.category) + '</span>' : '') +
        (j.confidential ? '<span class="lbl hide">非公開</span>' : '') + '</div>' +
        '<h2>' + esc(j.title) + '</h2><p class="co">' + esc(j.company) + '</p>' +
        '<table class="job-meta"><tr><th>年収</th><td>' + range + '</td></tr><tr><th>勤務地</th><td>' + esc(j.location) + '</td></tr>' +
        (emp ? '<tr><th>雇用形態</th><td>' + esc(emp) + '</td></tr>' : '') + '</table>' +
        '<div class="job-body">' + (j.description || '') + '</div>' +
        '<div class="job-cta"><a class="btn btn-main" href="contact.html#candidate">この求人について相談する（無料）</a></div>';
      document.title = j.title + '｜ハイメリット エグゼクティブ';
      var h1 = document.querySelector('.phero h1'); if (h1) h1.textContent = j.title;

      // 構造化データ（JobPosting）
      var loc = String(j.location || '');
      var pref = PREFS.filter(function (p) { return loc.indexOf(p) === 0; })[0] || '';
      var ld = {
        '@context': 'https://schema.org/', '@type': 'JobPosting',
        title: j.title,
        description: j.description || esc(j.title),
        datePosted: (j.publishedAt || j.createdAt || '').slice(0, 10),
        hiringOrganization: { '@type': 'Organization', name: j.confidential ? 'ハイメリット株式会社（非公開求人）' : (j.company || 'ハイメリット株式会社'), sameAs: location.origin },
        jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressCountry: 'JP', addressRegion: pref, addressLocality: loc.replace(pref, '') } },
        identifier: { '@type': 'PropertyValue', name: 'ハイメリット株式会社', value: j.id },
        directApply: false
      };
      if (j.validThrough) ld.validThrough = j.validThrough;
      if (EMP[emp]) ld.employmentType = EMP[emp];
      if (j.salaryMin) {
        ld.baseSalary = { '@type': 'MonetaryAmount', currency: 'JPY', value: { '@type': 'QuantitativeValue', unitText: 'YEAR', minValue: j.salaryMin * 10000 } };
        if (j.salaryMax) ld.baseSalary.value.maxValue = j.salaryMax * 10000;
      }
      var sc = document.createElement('script');
      sc.type = 'application/ld+json';
      sc.textContent = JSON.stringify(ld).replace(/</g, '\\u003c');
      document.head.appendChild(sc);
    }));
  }

  if (!ready) return;
  stats(); jobs(); searchItems(); voices(); members(); newsLatest(); newsPage(); jobDetail();
})();
