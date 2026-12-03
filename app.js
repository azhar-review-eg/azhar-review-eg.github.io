const $ = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const BATCHES = [
  { key: 'questions', id: '', label: 'الدفعة 1', reviewed: true },
  { key: 'batch2', id: 'b2-', label: 'الدفعة 2', reviewed: true },
  { key: 'batch3', id: 'b3-', label: 'الدفعة 3', reviewed: true },
];
let grades = [], prog = store.get('azhar-progress.v1', {}), rev = store.get('azhar-review.v1', {}), installEvt = null;
let st = { view: 'home' }, timer = null;
let game = store.get('azhar-game.v1', { xp: 0, streak: 0, last: '', today: '', n: 0 });
const day = (d = new Date()) => d.toLocaleDateString('en-CA');
const LEVELS = ['مبتدئ', 'متحمس', 'مجتهد', 'محترف', 'نجم الدفعة', 'أسطورة'];
const lvl = () => Math.min(Math.floor(game.xp / 100), LEVELS.length - 1);
const GOAL = 10;
function touchDay() {
  const t = day();
  if (game.today !== t) {
    const y = day(new Date(Date.now() - 864e5));
    game.streak = game.last === y ? game.streak + 1 : 1; game.today = t; game.n = 0;
  }
  game.last = t;
}
function award(ok) { touchDay(); game.n++; if (ok) game.xp += 10; store.set('azhar-game.v1', game); }
const PRAISE = ['ممتاز!', 'شغل عالي!', 'كمّل كده!', 'ضربة معلم!', 'تمام جدًا!', 'إجابة قوية!'];
const RETRY = ['قربت، شوف الشرح', 'محصلش حاجة، الغلط بيعلّم', 'خدها قاعدة وكمل', 'المرة الجاية أحسن'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const tag = (b, s) => b.reviewed && !(s && s.unreviewed) ? '<span class="tag">راجعها معلم</span>' : '<span class="tag warn">لم تُراجع بعد</span>';
function go(v) { clearInterval(timer); st = v; render(); window.scrollTo(0, 0); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (st.view === 'home') render(); });
function head() { return '<h1>مراجعة الأزهر النهائية</h1><div class="sub">نسخة تجريبية · الدفعات 1 و2 و3 في النحو راجعها معلم. أسئلة الابتدائي (الخامس والسادس) لم تُراجع بعد</div>'; }
function home() {
  let h = head();
  const L = lvl(), into = game.xp - L * 100, todayN = game.today === day() ? game.n : 0, ring = Math.min(todayN / GOAL, 1);
  h += `<div class="hero"><div class="hero-top"><div><div class="lvl">مستوى ${L + 1} · ${LEVELS[L]}</div><div class="xp">${game.xp} نقطة</div></div><div class="streak">🔥 ${game.today === day() || game.last === day(new Date(Date.now() - 864e5)) ? game.streak : 0}<small>يوم متتالي</small></div></div><div class="bar big"><i style="width:${L >= LEVELS.length - 1 ? 100 : into}%"></i></div><div class="goal">هدف اليوم: ${Math.min(todayN, GOAL)} من ${GOAL} سؤال ${todayN >= GOAL ? '✅' : ''}</div><div class="bar thin"><i style="width:${ring * 100}%"></i></div></div>`;
  if (installEvt) h += '<button class="btn primary" data-a="install">ثبّت التطبيق على جهازك</button>';
  for (const g of grades) {
    h += `<div class="card"><div class="sub">${esc(g.stage)}</div><h2>${esc(g.name)}</h2>`;
    for (const s of g.subjects) {
      const p = prog[g.id + '/' + s.id];
      h += `<button class="btn" data-a="subject" data-g="${g.id}" data-s="${s.id}">${esc(s.name)}<div class="sub">${p ? p.right + ' إجابة صحيحة في ' + p.done + ' محاولة' : (s.questions.length + s.batch2.length + s.batch3.length) + ' سؤال · ' + s.cards.length + ' بطاقات'}</div></button>`;
    }
    h += '</div>';
  }
  return h + '<footer>يعمل بدون إنترنت بعد أول فتح. تقدمك محفوظ على جهازك فقط. لا تعتمد على التطبيق وحده في المذاكرة.</footer>';
}
const find = () => { const g = grades.find(x => x.id === st.g); return [g, g.subjects.find(x => x.id === st.s)]; };
function subject() {
  const [g, s] = find(); const p = prog[g.id + '/' + s.id];
  let h = `<button class="btn ghost" data-a="home">← الرئيسية</button><div class="sub">${esc(g.name)}</div><h1>${esc(s.name)}</h1><div class="card"><ul>${s.summary.map(x => '<li>' + esc(x) + '</li>').join('')}</ul></div>`;
  for (const b of BATCHES) {
    const n = s[b.key].length; if (!n) continue;
    h += `<div class="card"><h2>${b.label} ${tag(b, s)}</h2><div class="row"><button class="btn primary" data-a="quiz" data-b="${b.key}">تدريب (${n})</button><button class="btn" data-a="quiz" data-b="${b.key}" data-t="1">امتحان بوقت</button><button class="btn" data-a="review" data-b="${b.key}">وضع المراجعة</button></div></div>`;
  }
  h += '<div class="card"><h2>' + (s.batch2.length ? 'كل الدفعات معًا' : 'كل الأسئلة معًا') + '</h2><div class="row"><button class="btn" data-a="quiz" data-b="all">اختبار مختلط</button><button class="btn" data-a="cards">بطاقات حفظ</button></div></div>';
  h += `<div class="card"><h2>نقاط ضعفك</h2>${p && p.wrong.length ? '<div class="note">' + p.wrong.map(esc).join('، ') + '</div>' : '<div class="sub">لسه مفيش نقاط ضعف مسجلة.</div>'}</div>`;
  return h;
}
function quiz() {
  const [g, s] = find(), q = st.qs[st.i];
  if (st.done || (st.timed && st.left <= 0)) {
    if (!st.saved) { st.saved = true; const k = g.id + '/' + s.id, p = prog[k] || { done: 0, right: 0, wrong: [] }; prog[k] = { done: p.done + 1, right: p.right + st.right, wrong: [...new Set([...st.wrong, ...p.wrong])].slice(0, 12) }; store.set('azhar-progress.v1', prog); clearInterval(timer); }
    const pct = st.right / st.qs.length, stars = pct >= 0.9 ? 3 : pct >= 0.6 ? 2 : pct > 0 ? 1 : 0;
    const line = stars === 3 ? 'مستواك عالي، كمّل' : stars === 2 ? 'قريب جدًا من القمة' : 'كل محاولة بتقويك، جرّب تاني';
    return `<h1>النتيجة</h1><div class="card result"><div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><div class="big-n">${st.right} / ${st.qs.length}</div><div class="sub">${line} · +${st.right * 10} نقطة</div></div><button class="btn primary" data-a="again">جرّب تاني</button>${st.wrong.length ? '<div class="note">راجع: ' + [...new Set(st.wrong)].map(esc).join('، ') + '</div>' : ''}<button class="btn primary" data-a="subject">رجوع للمادة</button>`;
  }
  const done = st.pick !== null;
  return `<div class="sub">سؤال ${st.i + 1} من ${st.qs.length}${st.timed ? ' · الوقت ' + fmt(st.left) : ''}</div><div class="bar"><i style="width:${(st.i / st.qs.length) * 100}%"></i></div><h2>${esc(q.q)}</h2>` +
    q.options.map((o, n) => `<button class="btn ${done ? (n === q.answer ? 'ok' : n === st.pick ? 'bad' : '') : ''}" data-a="pick" data-n="${n}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('') +
    (done ? `<div class="note ${st.pick === q.answer ? 'good' : 'miss'}"><b>${st.pick === q.answer ? '✔ ' : '✖ '}${esc(st.msg || '')}</b>${st.pick === q.answer ? ' <span class="pts">+10</span>' : ''}<br>${esc(q.why)}</div><button class="btn primary" data-a="next">${st.i + 1 >= st.qs.length ? 'النتيجة' : 'السؤال التالي'}</button>` : '') +
    '<button class="btn ghost" data-a="subject">إنهاء</button>';
}
function cards() {
  const [g, s] = find(), c = s.cards[st.i % s.cards.length];
  return `<div class="sub">بطاقة ${st.i % s.cards.length + 1} من ${s.cards.length}</div><h2>${esc(c.front)}</h2>${st.show ? '<div class="note">' + esc(c.back) + '</div>' : '<button class="btn" data-a="show">اعرض الإجابة</button>'}<button class="btn primary" data-a="nextcard">التالية</button><button class="btn ghost" data-a="subject">رجوع</button>`;
}
function review() {
  const [g, s] = find(), b = BATCHES.find(x => x.key === st.b), list = s[b.key];
  const key = n => `${g.id}/${s.id}/${b.id}q${n + 1}`;
  const out = list.map((q, n) => { const r = rev[key(n)]; return key(n) + ': ' + (r && r.ok === true ? 'معتمد' : r && r.ok === false ? 'يحتاج تعديل' : 'لم يُراجع') + (r && r.note ? ' - ' + r.note : ''); }).join('\n');
  let h = `<button class="btn ghost" data-a="subject">← رجوع</button><h1>وضع المراجعة</h1><div class="sub">${esc(g.name)} · ${b.label}</div>`;
  list.forEach((q, n) => { const k = key(n), r = rev[k] || {}; h += `<div class="card"><div class="id">${k}</div><b>${n + 1}. ${esc(q.q)}</b><div>الإجابة: ${esc(q.options[q.answer])}</div><div class="sub">${esc(q.why)}</div><div class="row"><button class="btn ${r.ok === true ? 'ok' : ''}" data-a="mark" data-k="${k}" data-v="1">معتمد</button><button class="btn ${r.ok === false ? 'bad' : ''}" data-a="mark" data-k="${k}" data-v="0">يحتاج تعديل</button></div><input type="text" placeholder="ملاحظة" value="${esc(r.note || '')}" data-a="note" data-k="${k}"></div>`; });
  return h + `<h2>النتيجة</h2><pre>${esc(out)}</pre><button class="btn primary" data-a="copy">انسخ نتيجة المراجعة</button><div id="copied" class="sub"></div>`;
}
function render() { $.innerHTML = ({ home, subject, quiz, cards, review })[st.view](); }
function startQuiz(b, timed) {
  const [g, s] = find(); const list = b === 'all' ? [...s.questions, ...s.batch2, ...s.batch3] : s[b];
  st = { view: 'quiz', b, g: st.g, s: st.s, qs: shuffle(list), combo: 0, i: 0, pick: null, right: 0, wrong: [], timed, left: list.length * 60, done: false, saved: false };
  if (timed) timer = setInterval(() => { st.left--; if (st.left <= 0) render(); else { const el = document.querySelector('.sub'); if (el) el.textContent = `سؤال ${st.i + 1} من ${st.qs.length} · الوقت ${fmt(st.left)}`; } }, 1000);
}
$.addEventListener('click', e => {
  const t = e.target.closest('[data-a]'); if (!t) return; const a = t.dataset.a, d = t.dataset;
  if (a === 'home') go({ view: 'home' });
  else if (a === 'subject') go(d.g ? { view: 'subject', g: d.g, s: d.s } : { view: 'subject', g: st.g, s: st.s });
  else if (a === 'quiz') { startQuiz(d.b, !!d.t); render(); window.scrollTo(0, 0); }
  else if (a === 'pick') { const q = st.qs[st.i]; st.pick = +d.n; const ok = st.pick === q.answer; if (ok) { st.right++; st.combo = (st.combo || 0) + 1; st.msg = st.combo >= 3 ? 'كومبو ×' + st.combo + ' 🔥' : pick(PRAISE); buzz(20); } else { st.wrong.push(q.topic); st.combo = 0; st.msg = pick(RETRY); } award(ok); render(); }
  else if (a === 'next') { if (st.i + 1 >= st.qs.length) st.done = true; else { st.i++; st.pick = null; } render(); window.scrollTo(0, 0); }
  else if (a === 'again') { startQuiz(st.b || 'all', st.timed); render(); window.scrollTo(0, 0); }
  else if (a === 'cards') go({ view: 'cards', g: st.g, s: st.s, i: 0, show: false });
  else if (a === 'show') { st.show = true; render(); }
  else if (a === 'nextcard') { st.i++; st.show = false; render(); }
  else if (a === 'review') go({ view: 'review', g: st.g, s: st.s, b: d.b });
  else if (a === 'mark') { rev[d.k] = { note: '', ...rev[d.k], ok: d.v === '1' }; store.set('azhar-review.v1', rev); const y = window.scrollY; render(); window.scrollTo(0, y); }
  else if (a === 'copy') { const txt = document.querySelector('pre').textContent; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { document.getElementById('copied').textContent = 'تم النسخ'; }).catch(() => { document.getElementById('copied').textContent = 'تعذر النسخ، حدد النص يدويًا'; }); }
  else if (a === 'install' && installEvt) { installEvt.prompt(); installEvt = null; render(); }
});
$.addEventListener('change', e => { const t = e.target; if (t.dataset.a === 'note') { rev[t.dataset.k] = { ok: null, ...rev[t.dataset.k], note: t.value }; store.set('azhar-review.v1', rev); } });
// subject buttons on home carry data-g/data-s; a plain 'subject' click inside a view uses state
fetch('data.json').then(r => r.json()).then(j => { grades = j; render(); });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
