// Coin tray: the resting pile and the falling-coin payout animation.

// Mechanical rolling counter: each digit is a drum that rolls to its number.
function createOdometer(el, minDigits = 5) {
  let digits = [];
  function build(count) {
    el.innerHTML = '';
    digits = [];
    for (let i = 0; i < count; i++) {
      const d = document.createElement('span');
      d.className = 'odo-digit';
      d.innerHTML = `<span class="odo-strip">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<span>${n}</span>`).join('')}</span>`;
      el.appendChild(d);
      digits.push(d);
    }
  }
  build(minDigits);
  return function set(value, instant = false) {
    const str = String(Math.max(0, Math.floor(value)));
    if (str.length > digits.length) build(str.length);
    const padded = str.padStart(digits.length, '0');
    const firstSig = digits.length - str.length;
    digits.forEach((d, i) => {
      const strip = d.firstChild;
      if (instant) strip.style.transition = 'none';
      strip.style.transform = `translateY(${-10 * Number(padded[i])}%)`;
      if (instant) { void strip.offsetWidth; strip.style.transition = ''; }
      d.classList.toggle('lead', i < firstSig);
    });
    el.setAttribute('aria-label', `${value} coins`);
  };
}

export function createCoinTray({ tray, pile, balanceEl, config, sfx }) {
  let shownBalance = 0;
  const setOdometer = createOdometer(balanceEl);
  let pileCount = 0;
  let active = null;

  // Deterministic heap layout (fills from the middle out and up) so coins don't jump around.
  const SLOTS = (() => {
    const out = [];
    const rows = [10, 9, 8, 7, 5, 4, 2];
    rows.forEach((count, layer) => {
      for (let j = 0; j < count; j++) {
        const off = j - (count - 1) / 2;
        const jitter = ((Math.sin((layer * 31 + j) * 12.9898) * 43758.5453) % 1);
        out.push({
          x: 50 + off * 9.2 + jitter * 2.5,
          bottom: layer * 13 + Math.abs(jitter) * 4,
          z: layer * 20 + j,
          order: layer * 1.6 + Math.abs(off) * 0.55 + Math.abs(jitter) * 0.3,
        });
      }
    });
    return out.sort((a, b) => a.order - b.order);
  })();
  const slot = (k) => SLOTS[k % SLOTS.length];

  function addPileCoin(k, visible = true) {
    const s = slot(k);
    const c = document.createElement('i');
    c.className = 'coin';
    c.style.left = `${s.x}%`;
    c.style.bottom = `${s.bottom}%`;
    c.style.zIndex = s.z;
    if (!visible) c.style.visibility = 'hidden';
    pile.appendChild(c);
    return c;
  }

  function pileTarget(balance) { return Math.min(config.maxPileCoins, balance > 0 ? Math.ceil(Math.sqrt(balance) * 3) : 0); }

  function renderPile(balance) {
    pile.innerHTML = '';
    pileCount = pileTarget(balance);
    for (let k = 0; k < pileCount; k++) addPileCoin(k);
  }

  function setBalance(v, bump = false, instant = false) {
    shownBalance = v;
    setOdometer(v, instant);
    if (bump) {
      balanceEl.classList.remove('bump');
      void balanceEl.offsetWidth;
      balanceEl.classList.add('bump');
    }
  }

  function sync(balance, instant = true) { setBalance(balance, false, instant); renderPile(balance); }

  /** Animate `amount` coins into the tray, ending at `finalBalance`. Returns { done, skip }. */
  function payout(amount, finalBalance, { fast = false } = {}) {
    if (amount <= 0) { sync(finalBalance); return { done: Promise.resolve(), skip() {} }; }
    const startBalance = finalBalance - amount;
    const n = Math.min(config.maxFallingCoins, amount);
    const targetPile = pileTarget(finalBalance);
    const trayRect = tray.getBoundingClientRect();
    const mouth = tray.querySelector('.chute-mouth').getBoundingClientRect();
    const fromX = mouth.left + mouth.width / 2 - trayRect.left;
    const fromY = mouth.bottom - trayRect.top - 10;
    const anims = [];
    const extras = [];
    let landed = 0;
    let skipped = false;

    const promises = [];
    for (let c = 0; c < n; c++) {
      // Each falling coin lands on a pile slot (new slots while the pile grows, else on top).
      let target;
      if (pileCount < targetPile) target = addPileCoin(pileCount++, false);
      else target = pile.children[Math.floor(Math.random() * pile.children.length)] || null;
      const tr = target ? target.getBoundingClientRect() : { left: trayRect.left + trayRect.width / 2, top: trayRect.bottom - 60, width: 0 };
      const toX = tr.left + tr.width / 2 - trayRect.left;
      const toY = tr.top - trayRect.top - 6;

      const coin = document.createElement('i');
      coin.className = 'coin falling-coin';
      coin.style.left = `${fromX}px`;
      coin.style.top = `${fromY}px`;
      coin.style.opacity = '0';
      tray.appendChild(coin);
      extras.push(coin);

      const dx = toX - fromX;
      const dy = toY - fromY;
      const dur = fast ? 380 : 750 + Math.random() * 150;
      const delay = c * (fast ? 25 : 85);
      const flips = 2 + Math.floor(Math.random() * 3);
      const a = coin.animate(
        [
          { transform: 'translate(0,0) rotateX(0deg) scale(.7)', opacity: 1 },
          { transform: `translate(${dx * 0.75}px, ${dy}px) rotateX(${flips * 180 - 40}deg) scale(1)`, opacity: 1, offset: 0.62, easing: 'ease-out' },
          { transform: `translate(${dx * 0.9}px, ${dy - 14}px) rotateX(${flips * 180 - 10}deg) scale(1)`, opacity: 1, offset: 0.8, easing: 'ease-in' },
          { transform: `translate(${dx}px, ${dy}px) rotateX(${flips * 180 + 70}deg) scaleY(.5)`, opacity: 1 },
        ],
        { duration: dur, delay, easing: 'cubic-bezier(.45,0,.9,.6)', fill: 'forwards' },
      );
      anims.push(a);
      promises.push(a.finished.catch(() => {}).then(() => {
        coin.remove();
        if (target) target.style.visibility = '';
        landed += 1;
        if (!skipped) {
          sfx.coin();
          setBalance(Math.round(startBalance + (amount * landed) / n), true);
        }
      }));
    }

    const done = Promise.all(promises).then(() => {
      extras.forEach((e) => e.remove());
      sync(finalBalance, false);
      active = null;
    });

    active = {
      done,
      skip() {
        if (skipped) return;
        skipped = true;
        anims.forEach((a) => { try { a.finish(); } catch { /* ok */ } });
        setBalance(finalBalance, true);
      },
    };
    return active;
  }

  return { sync, payout, skip() { active?.skip(); }, get busy() { return !!active; } };
}
