const root = document.documentElement, $ = s => document.querySelector(s);
const M = {
  uk: { stale: a => `Нових публікацій не було ${a}.`, h: 'год', d: 'дн.', hint: 'Шукаємо в усіх опублікованих новинах.', fail: 'Не вдалося завантажити новини для пошуку. Перевірте з’єднання й спробуйте ще раз.', found: 'Знайдено', cut: ', показано 80 найновіших', none: 'Нічого не знайдено. Спробуйте коротше слово або прізвище.', loc: 'uk-UA', tz: 'Europe/Kyiv' },
  pl: { stale: a => `Brak nowych publikacji od ${a}.`, h: 'godz.', d: 'dni', hint: 'Szukamy we wszystkich opublikowanych wiadomościach.', fail: 'Nie udało się wczytać wiadomości do wyszukiwania. Sprawdź połączenie i spróbuj ponownie.', found: 'Znaleziono', cut: ', pokazano 80 najnowszych', none: 'Nic nie znaleziono. Spróbuj krótszego słowa lub nazwiska.', loc: 'pl-PL', tz: 'Europe/Warsaw' },
}[root.lang];
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

$('#theme')?.addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark'; store.set('theme', root.dataset.theme);
});

const age = (Date.now() - +root.dataset.newest) / 36e5;
if (age > +root.dataset.stale) { const p = $('#stale'); p.textContent = M.stale(age < 48 ? `${Math.round(age)} ${M.h}` : `${Math.round(age / 24)} ${M.d}`); p.hidden = false; }

const cur = $('.nav [aria-current]'); if (cur) { const n = cur.parentElement; n.scrollLeft = cur.offsetLeft - n.clientWidth / 2 + cur.offsetWidth / 2; }

// A headline and its nail on the map light up together.
document.addEventListener('pointerover', e => { const id = e.target.closest?.('[data-id]')?.dataset.id; for (const p of document.querySelectorAll('.pin[data-id]')) p.classList.toggle('on', p.dataset.id === id); });

const q = $('#q');
if (q) {
  const list = $('#results'), msg = $('#found'), rel = q.dataset.root;
  const norm = s => s.toLowerCase().replace(/[’'ʼ`]/g, '').replace(/[ąćęłńóśźż]/g, c => 'acelnoszz'['ąćęłńóśźż'.indexOf(c)]);
  let data, timer;
  const load = () => data ??= fetch(rel + 'search.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(a => a.map(x => ({ x, h: norm(x[0] + ' ' + x[3] + ' ' + x[4]) })));
  const fmt = new Intl.DateTimeFormat(M.loc, { timeZone: M.tz, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const go = async () => {
    const v = q.value.trim(), w = norm(v).split(/\s+/).filter(Boolean).map(t => t.length > 5 ? t.slice(0, -2) : t);
    history.replaceState(null, '', v ? '?q=' + encodeURIComponent(v) : location.pathname);
    if (v.length < 2) { list.replaceChildren(); msg.textContent = M.hint; return; }
    let d; try { d = await load(); } catch { data = null; msg.textContent = M.fail; return; }
    if (q.value.trim() !== v) return;
    const hit = d.filter(e => w.every(t => e.h.includes(t))).sort((a, b) => b.x[2] - a.x[2]);
    msg.textContent = hit.length ? `${M.found}: ${hit.length}${hit.length > 80 ? M.cut : ''}` : M.none;
    list.replaceChildren(...hit.slice(0, 80).map(({ x }) => {
      const li = document.createElement('li'), t = document.createElement('time'), box = document.createElement('div'), a = document.createElement('a'), s = document.createElement('span');
      t.textContent = fmt.format(x[2]); a.textContent = x[0]; a.href = rel + x[1];
      s.textContent = x[3]; box.append(a, s); li.append(t, box); return li;
    }));
  };
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(go, 120); });
  q.form.addEventListener('submit', e => { e.preventDefault(); go(); });
  q.value = new URLSearchParams(location.search).get('q') ?? ''; if (q.value) go(); else q.focus();
}
