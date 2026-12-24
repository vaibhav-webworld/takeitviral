// Booking without leaving the page. Any link to the calendar opens this sheet instead.
// Three quick questions first, so the calls that get booked are worth having. The answers go
// into the booking notes. If the calendar can't load, they still get a normal link to it.
const PAGE = 'https://cal.com/vaibhav-kanda/15min';
const SLUG = new URL(PAGE).pathname.slice(1);
const SCRIPT = 'https://app.cal.com/embed/embed.js';

const $ = (s, el = document) => el.querySelector(s);
const sheet = $('#book');
const frame = $('.frame', sheet);
const title = $('h2', sheet);
const about = $('.about', sheet);
const lost = $('.lost', sheet);
const look = $('.look', sheet);
const pout = $('.pout');

// prices are written once, on the plans in index.html
const prices = Object.fromEntries([...document.querySelectorAll('[data-price]')].map((a) => [a.dataset.plan, +a.dataset.price]));
const [smallest, floor] = Object.entries(prices).sort((a, b) => a[1] - b[1])[0];
const money = (n) => `$${n.toLocaleString('en-US')}`;

const said = { when: '', upTo: 0, link: '' }; // kept for the visit, so nobody is asked twice
let plan = '';
let talkedDown = false;

let broken = false;
let calendar = ''; // wait, ready or lost
let shown = ''; // what the calendar on screen was filled in with
let slow = 0;
let booked = false;
let pouted = false;
let feel;
let who;

function show(state, h, p, mood) {
  sheet.dataset.state = state;
  if (h) title.textContent = h;
  if (p) about.textContent = p;
  if (mood !== undefined) feel($('.kanda', sheet), mood);
  // a mouse can type straight away. On a phone the keyboard waits until it's asked for
  if (state === 'link' && matchMedia('(pointer:fine)').matches) look.elements.link.focus();
  else title.focus({ preventScroll: true });
}
function calendarIs(state) {
  calendar = state;
  if (['wait', 'ready', 'lost'].includes(sheet.dataset.state)) sheet.dataset.state = state;
}

// Cal.com's queueing stub: calls wait in line until their script arrives
function load() {
  if (window.Cal) return;
  const cal = (window.Cal = (...args) => { cal.q.push(args); });
  Object.assign(cal, { q: [], ns: {}, loaded: true });
  const s = document.createElement('script');
  s.src = SCRIPT;
  s.onerror = () => { broken = true; calendarIs('lost'); };
  document.head.append(s);
  cal('init', { origin: 'https://app.cal.com' });
  cal('ui', { theme: 'light', hideEventTypeDetails: true, layout: 'month_view', cssVarsPerTheme: { light: { 'cal-brand': '#0d0b0e' } } });
  cal('on', { action: 'linkReady', callback: () => { clearTimeout(slow); calendarIs('ready'); } });
  cal('on', { action: 'linkFailed', callback: () => calendarIs('lost') });
  for (const action of ['bookingSuccessful', 'bookingSuccessfulV2']) cal('on', { action, callback: (e) => done(e.detail?.data) });
}

function done(data) {
  booked = true;
  const at = new Date(data?.startTime ?? data?.date ?? NaN);
  title.textContent = 'Booked.';
  about.textContent = Number.isNaN(+at) ? 'See you there.' : `See you ${at.toLocaleDateString('en-US', { weekday: 'long' })}.`;
  feel($('.kanda', sheet), 'thrilled');
}

// whatever hasn't been answered yet, then the calendar
function next(mood) {
  const price = prices[plan] ?? floor;
  if (!said.when) return show('when', 'When do we start?', 'Two taps and a link, then the calendar.', mood);
  if (said.upTo < price) {
    return show('price', `${money(price)} a month?`,
      talkedDown ? `That’s ${plan}, our smallest plan.` : plan ? `That’s the ${plan} plan.` : 'That’s where our plans start.', mood);
  }
  load(); // they're in. It can arrive while they type
  if (!said.link) return show('link', 'What do we watch first?', 'Your Instagram, YouTube or site.', mood);
  pick(price);
}

function pick(price) {
  const query = new URLSearchParams();
  if (who()) query.set('name', who());
  query.set('notes', [
    plan ? `${plan} plan, ${money(price)} a month works` : `From ${money(price)} a month works`,
    `Start: ${said.when}`,
    `Watch first: ${said.link}`,
  ].join('\n'));
  lost.querySelector('a').href = `${PAGE}?${query}`;
  show(broken ? 'lost' : 'wait', 'Pick a time.', plan ? `15 minutes, about the ${plan} plan.` : '15 minutes, one on one.', '');
  if (broken) return;
  if (`${query}` === shown) return calendarIs(calendar);
  shown = `${query}`;
  calendarIs('wait');
  frame.replaceChildren();
  clearTimeout(slow);
  slow = setTimeout(() => calendarIs('lost'), 12000);
  window.Cal('inline', { elementOrSelector: frame, calLink: SLUG, config: { theme: 'light', layout: 'month_view', ...Object.fromEntries(query) } });
}

const answers = {
  when(yes) {
    if (!yes) return show('later', 'Look around, then.', 'No rush.', 'ow');
    said.when = yes;
    next(yes === 'this month' ? 'thrilled' : '');
  },
  price(yes) {
    const price = prices[plan] ?? floor;
    if (yes) { said.upTo = price; return next('thrilled'); }
    if (price === floor) return show('notyet', 'Not yet, then.', 'Better to say it now than on a call.', '');
    plan = smallest;
    talkedDown = true;
    next('');
  },
};

export function booking({ mini, mood, who: name }) {
  feel = mood;
  who = name;
  if (!sheet.showModal) return;
  $('header', sheet).prepend(mini());
  $('.face', pout).append(mini('hurt'));

  function open(wanted = '') {
    pout.classList.remove('on');
    sheet.showModal();
    history.pushState({ book: true }, ''); // the back button closes it
    if (booked) return;
    plan = wanted;
    talkedDown = false;
    next('');
  }

  for (const poll of sheet.querySelectorAll('.poll')) {
    poll.addEventListener('click', (e) => { if (e.target.closest('button')) answers[poll.dataset.at](e.target.closest('button').value); });
  }
  look.addEventListener('submit', (e) => {
    e.preventDefault();
    const link = look.elements.link.value.trim();
    const real = (link.match(/[\p{L}\d]/gu) ?? []).length > 2;
    look.classList.toggle('odd', !real);
    look.elements.link.setAttribute('aria-invalid', !real);
    if (!real) return look.elements.link.focus();
    said.link = link;
    next('');
  });
  $('.none', look).addEventListener('click', () => { said.link = 'nothing online yet'; next(''); });
  for (const b of sheet.querySelectorAll('.redo')) b.addEventListener('click', () => next(''));

  const shut = () => (history.state?.book ? history.back() : sheet.close());
  addEventListener('popstate', () => { if (sheet.open) sheet.close(); });
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('.shut,.shut-it')) shut(); });
  sheet.addEventListener('close', () => {
    // not for people we just said "not yet" to
    if (booked || pouted || ['later', 'notyet'].includes(sheet.dataset.state)) return;
    pouted = true; // once per visit, then he lets it go
    pout.classList.add('on');
    setTimeout(() => pout.classList.remove('on'), 7000);
  });

  document.addEventListener('click', (e) => {
    const a = e.target.closest?.(`a[href^="${PAGE}"]`);
    if (!a || sheet.contains(a) || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    open(a.dataset.plan);
  });

  // takeitviral.com/#book starts here, for a link in a bio
  const direct = () => {
    if (location.hash !== '#book' || sheet.open) return;
    history.replaceState(null, '', location.pathname + location.search);
    open();
  };
  addEventListener('hashchange', direct);
  direct();
}
