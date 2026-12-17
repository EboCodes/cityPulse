(() => {
  // ── The one place to change the event. Gates time is Lagos time (UTC+1). ──
  const EVENT = {
    gates: '2027-03-27T19:00:00+01:00',
    endsAfterHours: 6,
  };

  const gates = new Date(EVENT.gates);
  const over = Date.now() > gates.getTime() + EVENT.endsAfterHours * 3600e3;
  const lagos = (opts) => gates.toLocaleDateString('en-GB', { timeZone: 'Africa/Lagos', ...opts });

  document.getElementById('year').textContent = new Date().getFullYear();
  document.querySelectorAll('.js-date').forEach((el) => { el.textContent = lagos({ weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); });
  document.querySelectorAll('.js-date-short').forEach((el) => { el.textContent = lagos({ day: 'numeric', month: 'short', year: 'numeric' }); });

  // After the night, the page turns into a "next one" signup instead of going stale.
  document.querySelectorAll('[data-when]').forEach((el) => {
    el.hidden = (el.dataset.when === 'past') !== over;
  });

  // Countdown to gates.
  const cd = { d: document.getElementById('cd-days'), h: document.getElementById('cd-hours'), m: document.getElementById('cd-mins') };
  function tick() {
    const ms = Math.max(0, gates.getTime() - Date.now());
    cd.d.textContent = Math.floor(ms / 864e5);
    cd.h.textContent = String(Math.floor(ms / 36e5) % 24).padStart(2, '0');
    cd.m.textContent = String(Math.floor(ms / 6e4) % 60).padStart(2, '0');
  }
  if (!over) { tick(); setInterval(tick, 30000); }

  // Entrance: added by script, so nothing is hidden if it fails.
  const parts = [...document.querySelectorAll('.night h2, .slot, .tickets h2, .tier, .qty, .fields, .stub-wrap, .end-mark')];
  parts.forEach((el, i) => { el.classList.add('rise'); el.style.transitionDelay = `${(i % 3) * 70}ms`; });
  const sweep = () => parts.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight * 0.92) el.classList.add('in'); });
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; sweep(); }); } }, { passive: true });
  addEventListener('hashchange', sweep);
  requestAnimationFrame(sweep);

  if (over) {
    wire(document.getElementById('notify'), document.getElementById('notify-status'), () => {
      const email = document.getElementById('n-email');
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
      email.setAttribute('aria-invalid', String(!ok));
      return ok ? null : email;
    }, "You're on the list. We'll email you when the next date is set.");
    return;
  }

  // Ticket builder: the stub updates as you choose.
  const form = document.getElementById('booking');
  const stub = document.getElementById('stub');
  const out = {
    tier: document.getElementById('stub-tier'),
    name: document.getElementById('stub-name'),
    qty: document.getElementById('stub-qty'),
    total: document.getElementById('stub-total'),
  };
  const qtyIn = document.getElementById('qty');
  const qtyOut = document.getElementById('qty-out');
  const minus = document.getElementById('qty-minus');
  const plus = document.getElementById('qty-plus');
  const nameIn = document.getElementById('f-name');
  const MAX = 10;
  const naira = (n) => `₦${n.toLocaleString('en-NG')}`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function render(bump) {
    const tier = form.querySelector('input[name="ticketType"]:checked');
    const qty = Number(qtyIn.value);
    out.tier.textContent = tier.closest('.tier').querySelector('.tier-name').textContent;
    out.qty.textContent = qty;
    out.total.textContent = naira(Number(tier.dataset.price) * qty);
    out.name.textContent = nameIn.value.trim() || 'Your name here';
    qtyOut.textContent = qty;
    minus.disabled = qty <= 1;
    plus.disabled = qty >= MAX;
    if (bump && !reduce) {
      stub.classList.add('bump');
      clearTimeout(render.t);
      render.t = setTimeout(() => stub.classList.remove('bump'), 160);
    }
  }
  form.addEventListener('change', () => render(true));
  nameIn.addEventListener('input', () => render(false));
  minus.addEventListener('click', () => { qtyIn.value = Math.max(1, Number(qtyIn.value) - 1); render(true); });
  plus.addEventListener('click', () => { qtyIn.value = Math.min(MAX, Number(qtyIn.value) + 1); render(true); });
  render(false);

  const errorBox = document.getElementById('form-error');
  wire(form, document.getElementById('status'), () => {
    const checks = [
      [nameIn, nameIn.value.trim().length > 0, 'your name'],
      [form.elements.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.elements.email.value.trim()), 'a valid email'],
      [form.elements.phone, /^\+?[0-9 ]{7,16}$/.test(form.elements.phone.value.trim()), 'a phone number'],
    ];
    const missing = checks.filter(([, ok]) => !ok);
    checks.forEach(([el, ok]) => el.setAttribute('aria-invalid', String(!ok)));
    if (!missing.length) { errorBox.hidden = true; return null; }
    const words = missing.map((m) => m[2]);
    errorBox.textContent = `Please add ${words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]}.`;
    errorBox.hidden = false;
    return missing[0][0];
  }, 'Request received. Check your email for payment details and your tickets.', () => { qtyIn.value = 1; render(false); });

  function wire(f, status, validate, okText, after) {
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bad = validate();
      if (bad) { bad.focus(); return; }
      const btn = f.querySelector('button[type="submit"]');
      const label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Sending…';
      status.className = 'status'; status.textContent = '';
      try {
        const r = await fetch(f.action, { method: 'POST', body: new FormData(f) });
        if (!r.ok) throw new Error(String(r.status));
        f.reset();
        if (after) after();
        status.classList.add('ok'); status.textContent = okText;
      } catch {
        status.classList.add('bad'); status.textContent = 'That did not go through. Check your connection and try again.';
      } finally {
        btn.disabled = false; btn.textContent = label;
      }
    });
  }
})();
