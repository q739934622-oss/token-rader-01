// Token Radar's dashboard. It reads window.RADAR (written beside dashboard/ by main.ts) and
// renders the ranked board, a filterable table, a per-protocol detail sheet with the model's own
// inputs and the protocol's farm plan, and the market multiples the model is built on.
// No network: every byte it shows is in data.js.
//
// The pure model below mirrors lib/model.ts line for line: the page recomputes each row from the
// snapshot figures and checks the number board.json carries, so the page's code and the board's
// data are visibly the same arithmetic.

// __PURE_MODEL_BEGIN__
function chainOf(p) { return p.chains && p.chains.length > 0 ? p.chains[0] : 'its main chain'; }
var L2_CHAINS = { 'Arbitrum': 1, 'Arbitrum Nova': 1, 'Optimism': 1, 'Base': 1, 'zkSync Era': 1, 'Linea': 1, 'Scroll': 1, 'Blast': 1, 'Mode': 1, 'Mantle': 1, 'Manta': 1, 'Starknet': 1, 'Polygon zkEVM': 1, 'Op_Bnb': 1, 'Boba': 1, 'Metis': 1, 'Fraxtal': 1, 'Ink': 1, 'Soneium': 1, 'Unichain': 1, 'World Chain': 1, 'Zora': 1, 'X Layer': 1, 'Zircuit': 1, 'Kroma': 1, 'Polygon': 1, 'Celo': 1, 'Gnosis': 1, 'Avalanche': 1, 'BSC': 1, 'BNB Chain': 1, 'Fantom': 1, 'Moonbeam': 1, 'Moonriver': 1 };
var CHEAP_CHAINS = { 'Solana': 1, 'Sui': 1, 'Aptos': 1, 'Near': 1, 'Sei': 1, 'Injective': 1, 'TON': 1, 'Tron': 1, 'Binance': 1, 'Stellar': 1, 'Cardano': 1, 'Algorand': 1, 'Hedera': 1, 'Tezos': 1, 'Polkadot': 1, 'Kusama': 1, 'Cosmos': 1, 'Osmosis': 1, 'dYdX': 1, 'Berachain': 1, 'Sonic': 1, 'Hyperliquid L1': 1, 'Monad': 1, 'MegaETH': 1 };
function gasFor(chain) {
  if (chain === 'Ethereum') return '$8';
  if (L2_CHAINS[chain]) return '$0.30';
  if (CHEAP_CHAINS[chain]) return '$0.05';
  return '$1';
}
function capitalFor(p) {
  if (p.tvl_usd >= 5e9) return 200;
  if (p.tvl_usd >= 1e9) return 120;
  if (p.tvl_usd >= 1e8) return 80;
  return 40;
}
function holdDaysFor(age) {
  if (age === null || age === undefined) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}
function actionFor(p, capital, chain) {
  var c = (p.category || '').toLowerCase();
  var name = p.name;
  if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0 || c.indexOf('uncollateralized') >= 0) return 'Lend $' + capital + ' of USDC on ' + name + ' (' + chain + ') and leave the deposit earning.';
  if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('leveraged farm') >= 0 || c.indexOf('liquidity manager') >= 0) return 'Add $' + capital + ' of liquidity to ' + name + "'s largest pool on " + chain + ' and keep the position open.';
  if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0 || c.indexOf('cede') >= 0) return 'Deposit $' + capital + ' into a ' + name + ' vault on ' + chain + ' and hold the vault shares.';
  if (c.indexOf('rwa') >= 0) return 'Mint $' + capital + ' of ' + name + "'s yield-bearing asset on " + chain + ' and hold it.';
  if (c.indexOf('derivative') >= 0 || c.indexOf('perpetual') >= 0 || c.indexOf('basis trading') >= 0) return 'Post $' + capital + ' of USDC as margin on ' + name + ' and open one small hedged position.';
  if (c.indexOf('prediction') >= 0) return 'Fund $' + capital + ' and take one position in a live market on ' + name + '.';
  if (c.indexOf('stable') >= 0) return 'Mint or hold $' + capital + ' of ' + name + "'s stable asset on " + chain + '.';
  if (c.indexOf('restak') >= 0 || c.indexOf('staking') >= 0) return 'Stake $' + capital + ' through ' + name + ' on ' + chain + ' and keep the receipt token.';
  if (c.indexOf('bridge') >= 0) return 'Bridge $' + capital + ' of USDC to ' + chain + ' through ' + name + ' and put the bridged funds to work in its app.';
  if (c.indexOf('insurance') >= 0) return 'Buy $' + capital + ' of cover from ' + name + ' on ' + chain + ' and keep the policy active.';
  if (c.indexOf('farm') >= 0) return 'Deposit $' + capital + ' into ' + name + "'s farm on " + chain + ' and keep the stake.';
  if (c.indexOf('index') >= 0) return 'Buy $' + capital + ' of ' + name + "'s index on " + chain + ' and hold it.';
  if (c.indexOf('payment') >= 0 || c.indexOf('card') >= 0) return 'Route $' + capital + ' of spending through ' + name + ' on ' + chain + ' and keep the account active.';
  if (c.indexOf('governance') >= 0) return 'Lock $' + capital + ' in ' + name + "'s governance on " + chain + ' and vote once.';
  if (c.indexOf('otc') >= 0) return 'Complete one trade of $' + capital + ' through ' + name + ' on ' + chain + '.';
  if (c.indexOf('btc') >= 0) return 'Deposit $' + capital + ' of BTC value through ' + name + ' on ' + chain + ' and hold the receipt.';
  if (c.indexOf('chain') >= 0) return 'Use $' + capital + ' on ' + chain + ' through ' + name + "'s own app and keep the position open.";
  return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and keep the position open.';
}
function actionNoun(p) {
  var c = (p.category || '').toLowerCase();
  if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0 || c.indexOf('uncollateralized') >= 0) return 'a deposit or a borrow';
  if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('leveraged farm') >= 0 || c.indexOf('liquidity manager') >= 0) return 'a swap or a liquidity add';
  if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0 || c.indexOf('cede') >= 0) return 'a vault deposit';
  if (c.indexOf('rwa') >= 0) return 'a mint or a hold';
  if (c.indexOf('derivative') >= 0 || c.indexOf('perpetual') >= 0 || c.indexOf('basis trading') >= 0) return 'a small trade';
  if (c.indexOf('prediction') >= 0) return 'a market position';
  if (c.indexOf('stable') >= 0) return 'a mint or a transfer';
  if (c.indexOf('restak') >= 0 || c.indexOf('staking') >= 0) return 'a stake or a restake';
  if (c.indexOf('bridge') >= 0) return 'a bridge';
  if (c.indexOf('insurance') >= 0) return 'a cover renewal';
  if (c.indexOf('farm') >= 0) return 'a stake';
  if (c.indexOf('index') >= 0) return 'a buy';
  if (c.indexOf('payment') >= 0 || c.indexOf('card') >= 0) return 'a payment';
  if (c.indexOf('governance') >= 0) return 'a vote';
  if (c.indexOf('otc') >= 0) return 'a trade';
  if (c.indexOf('btc') >= 0) return 'a deposit';
  if (c.indexOf('chain') >= 0) return 'a transaction in the app';
  return 'a deposit';
}
function stepText(step) {
  var s = step.text + ' Cost: ' + step.cost + '. Time: ' + step.time + '.';
  if (s.length > 600) s = s.slice(0, 596) + '...';
  if (s.length < 20) s = s + " Hold the position and check the protocol's own page.";
  return s;
}
function farmSteps(p) {
  var chain = chainOf(p);
  var capital = capitalFor(p);
  var hold = holdDaysFor(p.age_days);
  var gas = gasFor(chain);
  return [
    { text: 'Open a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.', cost: 'about ' + gas + ' of gas for the first transaction on ' + chain, time: '5 minutes' },
    { text: actionFor(p, capital, chain), cost: '$' + capital + ' of capital and about ' + gas + ' of gas', time: '15 minutes to set up' },
    { text: 'Do one qualifying action each week, such as ' + actionNoun(p) + '.', cost: 'about ' + gas + ' of gas a week', time: '10 minutes a week' },
    { text: 'Hold the position for at least ' + hold + ' days so the activity lands in more than one snapshot.', cost: 'the $' + capital + ' stays in the position', time: hold + ' days' },
    { text: "Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.", cost: 'no fee to check, and never pay to claim', time: '10 minutes' },
    { text: 'Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.', cost: 'nothing but the log', time: '5 minutes' }
  ].map(stepText);
}
function impliedOf(row, data) {
  var b = data.coefficients;
  var cm = data.category_log_med[row.category || 'Other'];
  if (cm === undefined) cm = data.global_log_med;
  var growth = Math.min(data.model.growth_cap, Math.max(data.model.growth_floor, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d)) / 100;
  var age = row.age_days === null || row.age_days === undefined ? data.med_age_days : row.age_days;
  var x0 = Math.log10(row.tvl_usd), x1 = cm, x2 = growth, x3 = Math.log10(age + 1), x4 = Math.log1p((row.chains || []).length);
  // Same summation order as lib/model.ts: b0 + (((((x0*b1) + x1*b2) + x2*b3) + x3*b4) + x4*b5).
  var s = x0 * b[1];
  s = s + x1 * b[2];
  s = s + x2 * b[3];
  s = s + x3 * b[4];
  s = s + x4 * b[5];
  return Math.max(1, Math.round(Math.pow(10, b[0] + s)));
}
// __PURE_MODEL_END__

(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  var state = { q: '', category: 'all', chain: 'all', tab: 'pre-token', sort: 'implied', dir: -1, selected: null };

  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd.format(n);
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  function fmtMult(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return 'x' + n.toFixed(2);
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    if (params.get('q')) state.q = params.get('q');
    if (params.get('category')) state.category = params.get('category');
    if (params.get('chain')) state.chain = params.get('chain');
    if (params.get('tab')) state.tab = params.get('tab');
    if (params.get('p')) state.selected = params.get('p');
  }
  function writeHash() {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.category !== 'all') params.set('category', state.category);
    if (state.chain !== 'all') params.set('chain', state.chain);
    if (state.tab !== 'pre-token') params.set('tab', state.tab);
    if (state.selected) params.set('p', state.selected);
    var next = params.toString();
    if (next) window.history.replaceState(null, '', '#' + next);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  function rows() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  function sortedRows(list) {
    var key = state.sort;
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (key === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (key === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (key === 'growth') { av = a.change_7d === null ? -Infinity : a.change_7d; bv = b.change_7d === null ? -Infinity : b.change_7d; }
      else if (key === 'age') { av = a.age_days === null ? Infinity : a.age_days; bv = b.age_days === null ? Infinity : b.age_days; }
      else if (key === 'multiple') { av = a.multiple; bv = b.multiple; }
      else { av = a.implied_value_usd; bv = b.implied_value_usd; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }

  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'mark' }), el('span', { class: 'brand-name', text: 'Token Radar' })),
      el('div', { class: 'top-meta' },
        el('span', null, 'Snapshot ', el('b', { text: DATA.as_of })),
        el('span', null, 'Source ', el('b', { text: 'DefiLlama protocol index' })),
        el('span', null, 'Model ', el('b', { text: DATA.model_version }))
      )
    );
  }

  function hero() {
    return el('section', { class: 'hero' },
      el('div', null,
        el('h1', { text: DATA.watchlist_size + ' watchlist protocols, ranked by what their token would be worth' }),
        el('p', { text: 'The watchlist is the floor: every protocol with at least $' + Math.round(DATA.floor_usd / 1e6) + 'M of TVL and no token on record. The early radar adds ' + DATA.early_size + ' pre-token protocols the watchlist leaves out, including large ones its parent rule skipped. Implied value is a model, not a price, and a protocol that records no token may still have one.' })
      ),
      el('div', { class: 'kpis' },
        el('div', { class: 'kpi' }, el('span', { text: 'Watchlist covered' }), el('b', null, DATA.watchlist_size + ' ', el('em', { text: '/ ' + DATA.watchlist_size }))),
        el('div', { class: 'kpi' }, el('span', { text: 'Pre-token rows scored' }), el('b', { text: String(DATA.board_size) })),
        el('div', { class: 'kpi' }, el('span', { text: 'Early rows beyond the watchlist' }), el('b', { text: String(DATA.early_size) })),
        el('div', { class: 'kpi' }, el('span', { text: 'Live-token protocols set aside' }), el('b', { text: String(DATA.live_size) })),
        el('div', { class: 'kpi' }, el('span', { text: 'Typical error, leave-one-out' }), el('b', null, 'x' + DATA.validation.loo.median_factor.toFixed(1), el('em', { text: ' median' }))),
        el('div', { class: 'kpi' }, el('span', { text: 'Live protocols the model learned from' }), el('b', { text: String(DATA.fit_n) }))
      )
    );
  }

  function controls() {
    var categories = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chains = Array.from(new Set(DATA.rows.reduce(function (acc, r) { return acc.concat(r.chains || []); }, []))).sort();
    var search = el('input', { type: 'search', id: 'q', placeholder: 'Search name, category or chain', value: state.q, 'aria-label': 'Search the board' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); render(); });
    var catSelect = el('select', { id: 'category', 'aria-label': 'Filter by category' },
      el('option', { value: 'all', text: 'All categories' }),
      categories.map(function (c) { return el('option', { value: c, text: c, selected: c === state.category ? 'selected' : null }); })
    );
    catSelect.addEventListener('change', function () { state.category = catSelect.value; writeHash(); render(); });
    var chainSelect = el('select', { id: 'chain', 'aria-label': 'Filter by chain' },
      el('option', { value: 'all', text: 'All chains' }),
      chains.map(function (c) { return el('option', { value: c, text: c, selected: c === state.chain ? 'selected' : null }); })
    );
    chainSelect.addEventListener('change', function () { state.chain = chainSelect.value; writeHash(); render(); });
    var pre = el('button', { type: 'button', 'aria-pressed': state.tab === 'pre-token' ? 'true' : 'false', text: 'Pre-token', onclick: function () { state.tab = 'pre-token'; render(); } });
    var live = el('button', { type: 'button', 'aria-pressed': state.tab === 'live' ? 'true' : 'false', text: 'Live token', onclick: function () { state.tab = 'live'; render(); } });
    return el('div', { class: 'controls' },
      el('div', { class: 'field' }, el('label', { for: 'q', text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { for: 'category', text: 'Category' }), catSelect),
      el('div', { class: 'field' }, el('label', { for: 'chain', text: 'Chain' }), chainSelect),
      el('div', { class: 'field' }, el('span', { class: 'sub', text: 'Token status' }), el('div', { class: 'tabs' }, pre, live)),
      el('span', { class: 'count', text: state.tab === 'pre-token' ? rows().length + ' rows shown' : DATA.live.length + ' live-token protocols' })
    );
  }

  function sortHeader(key, label) {
    return el('th', { scope: 'col' },
      el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; } render(); } },
        label,
        state.sort === key ? el('span', { 'aria-hidden': 'true', text: state.dir < 0 ? ' v' : ' ^' }) : null
      )
    );
  }

  function boardTable() {
    var list = sortedRows(rows());
    if (list.length === 0) {
      return el('div', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('p', { text: 'Clear the search or pick another category or chain to see the board again.' }),
        el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; writeHash(); render(); } })
      ));
    }
    var max = 0;
    list.forEach(function (r) { if (r.implied_value_usd > max) max = r.implied_value_usd; });
    if (!max) max = 1;
    var tbody = el('tbody');
    list.forEach(function (r) {
      var growth = r.change_7d === null ? 'n/a' : fmtPct(r.change_7d);
      var growthClass = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var tr = el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'rank', text: String(r.rank) }),
        el('td', null, el('div', { class: 'name' },
          el('b', { text: r.name }),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') })
        )),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + growthClass, text: growth }),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', { class: 'num', text: fmtMult(r.multiple) }),
        el('td', null, el('div', { class: 'implied' },
          el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((r.implied_value_usd / max) * 100)) + '%' })),
          el('span', { class: 'num', text: fmtUsd(r.implied_value_usd) })
        )),
        el('td', { class: 'why', text: r.rationale || '' }),
        el('td', null, el('span', { class: 'dot', text: 'no token' }))
      );
      tbody.appendChild(tr);
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Pre-token protocols, strongest implied value first. Select a row for its model and farm plan.' }),
          el('thead', null, el('tr', null,
            sortHeader('implied', 'Rank'),
            sortHeader('name', 'Protocol'),
            sortHeader('tvl', 'TVL'),
            sortHeader('growth', '7d'),
            sortHeader('age', 'Age'),
            sortHeader('multiple', 'Implied ×'),
            sortHeader('implied', 'Implied value'),
            el('th', { scope: 'col', text: 'Why' }),
            el('th', { scope: 'col', text: 'Token' })
          )),
          tbody
        )
      )
    );
  }

  function liveTable() {
    var tbody = el('tbody');
    DATA.live.forEach(function (r) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'num', text: 'live' }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.join(', ') : 'an unnamed chain') }))),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: fmtUsd(r.mcap_usd) }),
        el('td', null, el('span', { class: 'dot live', text: 'already trades' }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Token live: these protocols already trade, so their market cap is a fact, not a model. They are set aside from the pre-token ranking, and their market-cap-to-TVL ratios are what price the pre-token board.' }),
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Status' }), el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', text: 'TVL' }), el('th', { scope: 'col', text: '7d' }), el('th', { scope: 'col', text: 'Market cap' }), el('th', { scope: 'col', text: 'Token' }))),
          tbody
        )
      )
    );
  }

  function methodPanel() {
    var m = DATA.model;
    var v = DATA.validation;
    var b = DATA.coefficients;
    var wfRows = v.walk_forward.map(function (w) {
      var base = null;
      v.baseline_walk_forward.forEach(function (x) { if (x.cutoff === w.cutoff) base = x; });
      return el('div', { class: 'val-row' },
        el('span', { text: 'Listed after ' + w.cutoff }),
        el('b', { class: 'num', text: 'x' + w.mean_factor.toFixed(2) + ' mean · x' + w.median_factor.toFixed(2) + ' median' }),
        el('span', { class: 'sub', text: 'n=' + w.n + (base ? ' · old model x' + base.mean_factor.toFixed(2) : '') })
      );
    });
    var mults = (DATA.multiples || []).map(function (x) {
      return el('div', { class: 'mult' },
        el('span', { text: x.category }),
        el('b', null, fmtMult(x.multiple), x.from_market ? el('i', { text: ' market' }) : el('i', { text: ' · ' + x.live_comps + ' live' }))
      );
    });
    return el('section', { class: 'panel model method' },
      el('h2', null, 'Method & validation ', el('span', { text: 'MODEL ' + DATA.model_version })),
      el('div', { class: 'formula' },
        'log10(implied) = ' + b[0].toFixed(2) + ' + ' + b[1].toFixed(2) + ' x log10(TVL) + ' + b[2].toFixed(2) + ' x category log-median + ' + b[3].toFixed(2) + ' x growth + ' + b[4].toFixed(2) + ' x log10(age + 1) + ' + b[5].toFixed(2) + ' x log1p(chains)'
      ),
      el('p', { text: 'A ridge regression fitted on the ' + v.fit_n + ' live-token protocols in this snapshot that are not wrapped, staked, bridged or exchange products — the market has already priced their tokens, so their market caps are the ground truth. The category term is the median log10(market cap / TVL) of the live protocols in that category, shrunk toward the market-wide median of ' + fmtMult(DATA.global_multiple) + ' when the category has few live comparables. Growth is the seven-day TVL change, clamped to ' + m.growth_floor + '%…+' + m.growth_cap + '%; age is the days since first listing, and a protocol with no listing date uses the fit set\u2019s median age of ' + DATA.med_age_days + ' days; chains is log1p of the number of chains the protocol runs on. No protocol name is special-cased: the same fitted coefficients score every row.' }),
      el('p', { text: 'What the fit says: market cap grows slower than TVL (a 10x bigger TVL is worth about ' + (Math.pow(10, b[1])).toFixed(1) + 'x the value, not 10x), the category multiple carries the most weight after size, and seven-day growth and age barely move the value once size and category are in — the snapshot gives them almost no signal, so they enter with small weights rather than the large ones a hand-tuned model would guess.' }),
      el('div', { class: 'val' },
        el('h3', { text: 'How wrong is it, on protocols the model never saw?' }),
        el('div', { class: 'val-row' },
          el('span', { text: 'Leave-one-out, ' + v.loo.n + ' live protocols' }),
          el('b', { class: 'num', text: 'x' + v.loo.mean_factor.toFixed(2) + ' mean · x' + v.loo.median_factor.toFixed(2) + ' median' }),
          el('span', { class: 'sub', text: Math.round(v.loo.within_2x * 100) + '% within x2 · ' + Math.round(v.loo.within_3x * 100) + '% within x3 · rank correlation ' + (v.loo.spearman === null ? 'n/a' : v.loo.spearman.toFixed(2)) })
        ),
        el('div', { class: 'val-row' },
          el('span', { text: 'Same test, the old hand-tuned model' }),
          el('b', { class: 'num', text: 'x' + v.baseline_loo.mean_factor.toFixed(2) + ' mean · x' + v.baseline_loo.median_factor.toFixed(2) + ' median' }),
          el('span', { class: 'sub', text: 'same ' + v.baseline_loo.n + ' protocols, same ground truth' })
        ),
        wfRows
      ),
      el('p', { text: 'Walk-forward reads the same way: the model is fitted only on protocols listed before the date and tested on those listed after it, so a later listing cannot leak into its own prediction. Error is a multiple of the true market cap: x2 means the prediction was twice or half the real value. Live-token market caps are noisy — even the best fit here is typically off by a factor of three or four — so read the ranking as an ordering by expected value, not a price.' }),
      el('div', { class: 'mult-grid' }, mults)
    );
  }

  function notePanel() {
    return el('section', { class: 'note' },
      el('div', null, el('b', { text: 'Read it as a radar, not a price. ' }), 'Implied value is this entry\u2019s own claim about what a token would be worth if the protocol\u2019s record stayed as it is. It does not predict whether or when a token is issued.'),
      el('div', null, el('b', { text: 'No token on record is not no token. ' }), 'A protocol on this board records no token in the snapshot; its record may still miss one. Wrapped, staked and bridged products of tokens that already trade are left off the early radar, because they are not launches of their own.'),
      el('div', null, el('b', { text: 'Farm at your own risk. ' }), 'Every plan names its cost and its time. Never pay to claim an airdrop, and claim only from a link the protocol itself publishes.')
    );
  }

  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); });

  function openDetail(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    if (!row) return;
    state.selected = slug;
    writeHash();
    dialog.textContent = '';
    var steps = farmSteps(row);
    var recomputed = impliedOf(row, DATA);
    var match = recomputed === row.implied_value_usd;
    var b = DATA.coefficients;
    var logTvl = Math.log10(row.tvl_usd);
    var growthFrac = row.growth_pct / 100;
    var term = function (coef, x) { return coef.toFixed(2) + ' × ' + x.toFixed(2) + ' = ' + (coef * x).toFixed(2); };
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('span', { class: 'brand-name', text: 'Rank ' + row.rank + ' of ' + DATA.board_size }),
        el('h2', { id: 'detail-title', text: row.name }),
        el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + (row.chains && row.chains.length ? row.chains.join(', ') : 'an unnamed chain') })
      ),
      el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Implied value' }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'TVL, log10 (' + fmtUsd(row.tvl_usd) + ')' }), el('b', { class: 'num', text: term(b[1], logTvl) })),
        el('div', null, el('span', { text: 'Category log-median (' + row.cat_comps + (row.cat_comps === 1 ? ' live comp)' : ' live comps)') }), el('b', { class: 'num', text: term(b[2], row.cat_log_med) })),
        el('div', null, el('span', { text: 'Seven-day growth (' + fmtPct(row.change_7d) + ')' }), el('b', { class: 'num', text: term(b[3], growthFrac) })),
        el('div', null, el('span', { text: 'Age with no token, log10 (' + fmtAge(row.age_days) + ')' }), el('b', { class: 'num', text: term(b[4], row.log_age) })),
        el('div', null, el('span', { text: 'Chains, log1p (' + (row.chains ? row.chains.length : 0) + ' chain' + ((row.chains ? row.chains.length : 0) === 1 ? '' : 's') + ')' }), el('b', { class: 'num', text: term(b[5], Math.log1p(row.chains ? row.chains.length : 0)) })),
        el('div', null, el('span', { text: 'Intercept' }), el('b', { class: 'num', text: b[0].toFixed(2) })),
        el('div', null, el('span', { text: 'log10 implied' }), el('b', { class: 'num', text: row.log_pred.toFixed(2) })),
        el('div', { class: 'total' }, el('span', { text: 'Implied value' }), el('b', { class: 'num', text: fmtUsd(row.implied_value_usd) }))
      ),
      el('p', { class: match ? 'match' : 'mismatch', text: 'Model ' + DATA.model_version + ': the page recomputes this row as ' + fmtUsd(recomputed) + (match ? ', the same number board.json carries.' : ', which differs from the board: the data would be stale.') + ' This is an estimate, not a price.' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Farm plan' }),
      el('ol', { class: 'steps' }, steps.map(function (s) {
        var at = s.indexOf(' Cost: ');
        var action = at >= 0 ? s.slice(0, at) : s;
        var tail = at >= 0 ? s.slice(at + 1) : '';
        return el('li', null, el('b', { text: action }), el('span', { class: 'cost', text: tail }));
      }))
    ));
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function render() {
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    shell.appendChild(hero());
    shell.appendChild(controls());
    shell.appendChild(state.tab === 'pre-token' ? boardTable() : liveTable());
    if (state.tab === 'pre-token') shell.appendChild(methodPanel());
    if (state.tab === 'pre-token') shell.appendChild(notePanel());
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    if (state.selected) openDetail(state.selected);
  }

  readHash();
  render();
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog.open) dialog.close();
  });
})();
