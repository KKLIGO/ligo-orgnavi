/* 掲載中の求人（assets/jobs-data.js）を、トップの求人一覧と求人詳細ページに表示します。
 * microCMS をつないだあとは、microCMS の求人が上書きで表示されます。
 */
(function () {
  var JOBS = window.HM_JOBS || [];
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function link(j) { return 'job.html?id=' + encodeURIComponent(j.id) + '#' + encodeURIComponent(j.id); }

  /* ---- トップの求人一覧 ---- */
  var list = document.querySelector('[data-cms="jobs"]');
  if (list && JOBS.length) {
    list.innerHTML = JOBS.map(function (j) {
      return '<a class="job" href="' + link(j) + '" data-type="' + esc(j.type) + '"><div class="lbls"><span class="lbl">' + esc(j.type) + '</span>' +
        (j.category ? '<span class="lbl sub">' + esc(j.category) + '</span>' : '') + '</div><h3>' + esc(j.title) + '</h3><p class="co">' + esc(j.company) +
        '</p><dl><dt>給与</dt><dd><b>' + esc(j.salary.text) + '</b></dd><dt>勤務地</dt><dd>' + esc(j.location) + '</dd></dl><span class="more">詳細を見る ›</span></a>';
    }).join('');
    var note = document.querySelector('[data-cms="jobs-note"]');
    if (note) note.style.display = 'none';
  }

  /* ---- 求人詳細（job.html） ---- */
  var detail = document.querySelector('[data-cms="job-detail"]');
  if (!detail) return;
  var id = new URLSearchParams(location.search).get('id') || decodeURIComponent(location.hash.replace('#', ''));
  var j = JOBS.filter(function (x) { return x.id === id; })[0];
  if (!j) return;
  detail.setAttribute('data-static', '1');
  detail.innerHTML =
    '<div class="lbls"><span class="lbl">' + esc(j.type) + '</span>' + (j.category ? '<span class="lbl sub">' + esc(j.category) + '</span>' : '') + '</div>' +
    '<h2>' + esc(j.title) + '</h2><p class="co">' + esc(j.company) + '</p>' +
    (j.catch ? '<p class="job-catch">' + esc(j.catch) + '</p>' : '') +
    '<table class="job-meta"><tr><th>雇用形態</th><td>' + esc(j.type) + '</td></tr><tr><th>給与</th><td>' + esc(j.salary.text) + '</td></tr><tr><th>勤務地</th><td>' + esc(j.location) + '</td></tr></table>' +
    (j.points && j.points.length ? '<div class="job-points"><h3>ここがポイント</h3><ul>' + j.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>' : '') +
    (j.sections || []).map(function (s) { return '<section class="job-sec"><h3>' + esc(s[0]) + '</h3><div class="job-body">' + s[1] + '</div></section>'; }).join('') +
    '<section class="job-sec"><h3>紹介について</h3><div class="job-body"><p>本求人は、ハイメリット株式会社（有料職業紹介事業 許可番号 20-ユ-300212）による職業紹介の求人です。採用後は' + esc(j.company) + 'に' + esc(j.type) + 'として雇用されます。ご応募・ご相談は無料です。</p></div></section>' +
    '<div class="job-cta"><a class="btn btn-main" id="job-apply" href="contact.html#candidate">この求人に応募・相談する（無料）</a></div>';
  document.title = j.title + '｜' + j.company + '｜ハイメリット エグゼクティブ';
  var h1 = document.querySelector('.phero h1'); if (h1) h1.textContent = j.title;
  var cr = document.querySelector('.crumb'); if (cr) cr.lastChild.textContent = j.title;
  var apply = document.getElementById('job-apply');
  apply.addEventListener('click', function () {
    try { sessionStorage.setItem('hm_job', j.company + '「' + j.title + '」'); } catch (e) {}
  });

  /* ---- Google しごと検索向けの構造化データ（JobPosting） ---- */
  var EMP = { '正社員': 'FULL_TIME', 'アルバイト・パート': 'PART_TIME', '契約社員': 'CONTRACTOR' };
  var desc = '<p>' + esc(j.catch || '') + '</p>' + (j.sections || []).map(function (s) { return '<h3>' + esc(s[0]) + '</h3>' + s[1]; }).join('');
  var value = { '@type': 'QuantitativeValue', unitText: j.salary.unit };
  if (j.salary.max) { value.minValue = j.salary.min; value.maxValue = j.salary.max; } else { value.value = j.salary.min; }
  var ld = {
    '@context': 'https://schema.org/', '@type': 'JobPosting',
    title: j.title, description: desc, datePosted: j.posted,
    employmentType: EMP[j.type] || 'OTHER',
    hiringOrganization: { '@type': 'Organization', name: j.company },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressCountry: 'JP', addressRegion: j.pref, addressLocality: j.city, streetAddress: j.street, postalCode: j.postal || undefined } },
    baseSalary: { '@type': 'MonetaryAmount', currency: 'JPY', value: value },
    identifier: { '@type': 'PropertyValue', name: 'ハイメリット株式会社', value: j.id },
    directApply: false
  };
  var sc = document.createElement('script');
  sc.type = 'application/ld+json';
  sc.textContent = JSON.stringify(ld).replace(/</g, '\\u003c');
  document.head.appendChild(sc);
})();
