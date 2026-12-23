/* Theme switch, evidence rows and the chatbot drawing. */
{
  const $ = s => document.querySelector(s), root = document.documentElement, btns = document.querySelectorAll('.theme');
  const light = () => root.dataset.theme !== 'dark';
  const label = () => { btns.forEach(b => { b.textContent = light() ? 'Dark' : 'Light'; }); };
  const flip = () => {
    root.dataset.theme = light() ? 'dark' : 'light';
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
    label();
  };
  btns.forEach(b => b.addEventListener('click', flip));
  label();

  /* phone: the Ask button steps aside while you read down, and comes back when you scroll up */
  let last = scrollY;
  addEventListener('scroll', () => { if (Math.abs(scrollY - last) > 8) { root.classList.toggle('down', scrollY > last && scrollY > 200); last = scrollY; } }, { passive: true });

  /* a link to a row in the evidence table opens that row */
  const openRow = () => { const d = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (d?.id === 'did') d.querySelector('details').open = true; else if (d?.matches?.('details')) { d.open = true; d.scrollIntoView({ behavior: 'instant' }); } };
  addEventListener('hashchange', openRow); openRow();

  /* project cards: arrows move the row, nothing moves on its own */
  const row = $('.cards'), arrows = $('.arrows');
  if (row && arrows) {
    const [back, on] = arrows.children, calm = matchMedia('(prefers-reduced-motion:reduce)');
    const ends = () => { back.disabled = row.scrollLeft < 8; on.disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 8; };
    arrows.hidden = false;
    try { row.scrollLeft = +sessionStorage.getItem('cards') || 0; } catch {} /* coming back from a case study keeps your place */
    addEventListener('pagehide', () => { try { sessionStorage.setItem('cards', row.scrollLeft); } catch {} });
    ends();
    /* topic buttons. index.html?show=ai opens the row already narrowed, so a link can suit one job */
    const show = $('.show'), items = [...document.querySelectorAll('[data-tags]')], cards = [...row.children], count = $('#count');
    const pick = (k, first) => {
      const btns = [...show.children]; if (!btns.some(b => b.dataset.show === k)) k = '';
      btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.show === k));
      let n = 0; items.forEach(li => { const on = !k || li.dataset.tags.split(' ').includes(k); li.hidden = !on; n += on; });
      count.textContent = k ? `${n} of ${items.length} projects` : `${n} projects`;
      /* top tiles: the first one is wide when the number is odd */
      const big = items.filter(li => !li.hidden && !row.contains(li)); items.forEach(li => { li.className = ''; });
      if (big.length % 2) big[0].className = 'first';
      $('.more').hidden = cards.every(li => li.hidden);
      if (!first) { row.scrollLeft = 0; const u = new URL(location); k ? u.searchParams.set('show', k) : u.searchParams.delete('show'); history.replaceState(null, '', u); }
      ends();
    };
    show.hidden = false; pick(new URLSearchParams(location.search).get('show') || '', true);
    show.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.show); });
    row.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends);
    arrows.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const step = cards.find(li => !li.hidden).offsetWidth + parseFloat(getComputedStyle(row).columnGap), n = Math.max(1, Math.floor(row.clientWidth / step) - 1);
      row.scrollBy({ left: b.dataset.dir * step * n, behavior: calm.matches ? 'auto' : 'smooth' });
    });
  }

  /* case study contents: mark the section being read */
  const toc = [...document.querySelectorAll('.toc a')];
  if (toc.length) {
    const parts = toc.map(a => document.getElementById(a.hash.slice(1))); let wait = 0;
    const mark = () => { wait = 0; let i = parts.findLastIndex(p => p.getBoundingClientRect().top < innerHeight * .35); if (scrollY + innerHeight > root.scrollHeight - 4) i = parts.length - 1; toc.forEach((a, n) => n === Math.max(i, 0) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
    addEventListener('scroll', () => { wait ||= requestAnimationFrame(mark); }, { passive: true }); mark();
  }

  /* locked application names: Escape hides the note until you leave and come back; tap focuses it (Safari doesn't) */
  document.querySelectorAll('.lock-app').forEach(l => {
    l.addEventListener('keydown', e => { if (e.key === 'Escape') l.classList.add('shut'); });
    l.addEventListener('click', e => { l.classList.remove('shut'); e.target.closest('button')?.focus(); });
    for (const t of ['mouseleave', 'focusout']) l.addEventListener(t, () => l.classList.remove('shut'));
  });
  /* projects menu: close on Escape or a click elsewhere */
  const menu = $('.menu');
  addEventListener('click', e => { if (menu.open && (!menu.contains(e.target) || e.target.closest('.menu a'))) menu.open = false; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus(); } });

  /* corner marks: rest on the current page, slide to the link under the mouse or keyboard */
  const box = a => { const t = [...a.childNodes].find(n => n.nodeType === 3 && n.data.trim()), g = document.createRange(); g.selectNodeContents(t || a); return g.getBoundingClientRect(); };
  const marks = (home, links, rest) => {
    const m = document.createElement('span'); m.className = 'marks'; m.setAttribute('aria-hidden', 'true'); home.append(m);
    const go = a => {
      if (!a) { m.classList.remove('on'); return; }
      const r = box(a), h = home.getBoundingClientRect(), was = m.classList.contains('on');
      if (!r.width) return;
      m.classList.toggle('move', was); /* first time it appears in place, after that it slides */
      m.style.width = `${r.width + 14}px`; m.style.height = `${r.height + 6}px`;
      m.style.transform = `translate(${r.left - h.left - home.clientLeft - 7}px,${r.top - h.top - home.clientTop + home.scrollTop - 3}px)`;
      m.classList.add('on');
    };
    links.forEach(a => { a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') go(a); }); a.addEventListener('focus', () => go(a)); a.addEventListener('blur', () => go(rest())); a.addEventListener('pointerleave', () => go(rest())); });
    return () => go(rest());
  };
  const top = $('.top'), sheet = menu.lastElementChild;
  const settle = marks(top, [menu.firstElementChild, ...top.querySelectorAll('nav>a')], () => menu.open ? menu.firstElementChild : top.querySelector('nav>[aria-current],summary[aria-current]'));
  document.fonts.ready.then(settle); addEventListener('resize', settle); menu.addEventListener('toggle', settle);
  const rows = [...sheet.querySelectorAll('a')]; rows.forEach((a, n) => a.style.setProperty('--n', n));
  marks(sheet, rows, () => null);

  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* the grid behind the headline darkens near the mouse */
  const hero = $('.hero');
  if (hero && mouse) hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); hero.style.setProperty('--gx', `${e.clientX - r.left}px`); hero.style.setProperty('--gy', `${e.clientY - r.top}px`); }, { passive: true });

  /* a ring trails the normal mouse pointer, and says what a project card does. The pointer itself is never hidden */
  if (mouse && !still) {
    const ring = document.createElement('div'); ring.className = 'ring'; ring.setAttribute('aria-hidden', 'true'); ring.innerHTML = '<i></i><b></b>'; document.body.append(ring);
    const say = ring.lastElementChild; let x = 0, y = 0, tx = 0, ty = 0, frame = 0, last = 0;
    const step = now => { const k = 1 - Math.exp(-(now - last) / 55); last = now; x += (tx - x) * k; y += (ty - y) * k; if (Math.hypot(tx - x, ty - y) < .3) { x = tx; y = ty; frame = 0; } else frame = requestAnimationFrame(step); ring.style.transform = `translate(${x}px,${y}px)`; };
    const over = t => {
      const card = t.closest?.('a.card'), hot = t.closest?.('a,button,summary,label');
      if (card) say.textContent = 'Read the case study';
      ring.classList.toggle('tell', !!card); ring.classList.toggle('link', !card && !!hot);
      ring.classList.toggle('on', !t.closest?.('.vc,input,textarea'));
    };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      if (!ring.classList.contains('on')) { x = e.clientX; y = e.clientY; }
      tx = e.clientX; ty = e.clientY; over(e.target);
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
    }, { passive: true });
    addEventListener('scroll', () => { if (ring.classList.contains('on')) { const t = document.elementFromPoint(tx, ty); if (t) over(t); } }, { passive: true });
    root.addEventListener('pointerleave', () => ring.classList.remove('on'));
  }

  /* blocks below the first screen slide up a little as they arrive. They are never invisible */
  if (!still && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(es => { let n = 0; es.forEach(e => { if (e.isIntersecting) { e.target.style.setProperty('--late', `${n++ * 60}ms`); e.target.classList.add('in'); seen.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.mosaic>li,.jobs>li,.part>div,.cat>div,.stats').forEach(e => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('rise'); seen.observe(e); } });
  }

  const copy = $('.copy');
  if (copy && navigator.clipboard) {
    copy.hidden = false; const was = copy.textContent;
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Copied'; } catch { copy.textContent = copy.dataset.copy; } setTimeout(() => { copy.textContent = was; }, 2500); });
  }

  /* small working drawings in the case studies */
  const cases = $('#cases');
  if (cases) {
    const hours = m => { const h = m / 60; return `${Number.isInteger(h) ? h : h.toFixed(1)} hours`; };
    const run = () => { const n = +cases.value; $('#casesout').textContent = n; $('#byhand').textContent = hours(n * 10); $('#byscript').textContent = hours(n * 3); };
    $('#batch').hidden = false; cases.addEventListener('input', run); run();
  }
  const qty = $('#qty');
  if (qty) {
    const money = v => v.toLocaleString('en-US', { minimumFractionDigits: 2 }), tr = document.querySelectorAll('.slip tr');
    const run = () => {
      const n = +qty.value, sum = n * 320, off = n >= 20 ? sum * .1 : 0;
      $('#qtyout').textContent = n; tr[0].cells[0].textContent = `Desk frame x ${n}`; tr[1].cells[0].textContent = `Oak top x ${n}`;
      tr[0].cells[1].textContent = money(n * 200); tr[1].cells[1].textContent = money(n * 120);
      tr[2].hidden = !off; tr[2].cells[1].textContent = '-' + money(off); tr[3].cells[1].textContent = money(sum - off);
    };
    $('#quote').hidden = false; qty.addEventListener('input', run); run();
  }
  const sync = $('#price');
  if (sync) {
    let cents = 450;
    sync.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cents = Math.min(9975, Math.max(25, cents + +b.dataset.d)); sync.querySelectorAll('output').forEach(o => { o.textContent = (cents / 100).toFixed(2); }); });
  }
  const range = $('#range');
  if (range) {
    const [lo, hi] = range.querySelectorAll('input'), rows = [...range.querySelectorAll('li')];
    const run = () => { const a = +lo.value || 0, z = hi.value === '' ? Infinity : +hi.value; let n = 0; rows.forEach(li => { const ok = +li.dataset.p >= a && +li.dataset.p <= z; li.classList.toggle('off', !ok); n += ok; }); $('#rangeout').textContent = a > z ? 'The lowest price is above the highest.' : `${n} of ${rows.length} domains in this range.`; };
    range.addEventListener('input', run); run();
  }

  /* DF Safety: the report stays locked until each AI field is ticked */
  $('#dfdemo')?.addEventListener('change', () => {
    const left = document.querySelectorAll('#dfdemo input:not(:checked)').length;
    $('#dfout').textContent = left ? `Report locked. ${left} AI ${left > 1 ? 'fields' : 'field'} still to check.` : 'All 3 AI fields checked by a person. The report can go out.';
  });

  const list = $('#openlist');
  list?.addEventListener('click', () => {
    const t = $('#list'); t.hidden = !t.hidden;
    list.textContent = t.hidden ? 'Open the list' : 'Close the list'; list.setAttribute('aria-expanded', !t.hidden);
  });
}
