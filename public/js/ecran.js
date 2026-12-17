// Écran de l'atelier (télévision) : une colonne par mécanicien, temps prévu / temps passé de chaque OR.
// Ouvert par un lien secret (ecran.html?t=…), sans compte, en lecture seule. Rafraîchi toutes les 15 secondes ;
// entre deux rafraîchissements, les chronos en cours continuent de tourner à l'écran.
import { createApp, ref, computed, onMounted, onUnmounted, nextTick } from 'vue';

const token = new URLSearchParams(location.search).get('t') || '';
const REFRESH = 15000;

const hm = (h) => { const m = Math.max(0, Math.round((Number(h) || 0) * 60)); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
const clock = (v) => (v ? String(v).replace(' ', 'T').slice(11, 16) : '');
const STATUS = { open: 'À faire', in_progress: 'En cours', waiting_parts: 'Attente pièces', done: 'Terminé' };

createApp({
  setup() {
    const data = ref(null);
    const error = ref('');
    const fetchedAt = ref(Date.now());
    const now = ref(Date.now());
    let timers = [];

    const load = async () => {
      if (!token) { error.value = 'Lien incomplet : ouvrez le lien de l’écran donné dans le logiciel (Atelier → Écran atelier).'; return; }
      try {
        const r = await fetch(`/ecran-api/${encodeURIComponent(token)}`, { cache: 'no-store' });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'Serveur injoignable');
        data.value = j; fetchedAt.value = Date.now(); error.value = '';
        await nextTick(); resetScroll();
      } catch (e) { error.value = e.message === 'Failed to fetch' ? 'Connexion perdue avec le serveur du garage — nouvel essai dans 15 secondes…' : e.message; }
    };

    // Temps « en direct » : temps passé au dernier rafraîchissement + chronos en cours depuis
    const live = (spent, rate) => (Number(spent) || 0) + (rate || 0) * (now.value - fetchedAt.value) / 3.6e6;
    // (même marge que le logiciel : 30 secondes au-delà du temps prévu avant de passer en rouge)
    const level = (spent, planned) => (!(planned > 0) ? 'none' : spent - planned > 1 / 120 ? 'over' : spent >= 0.8 * planned ? 'warn' : 'ok');
    const width = (spent, planned) => `${Math.min(100, Math.round((planned > 0 ? spent / planned : 0) * 100))}%`;

    const columns = computed(() => {
      if (!data.value) return [];
      const cols = data.value.mechanics.map((m) => ({ key: 'm' + m.id, mech: m, orders: data.value.orders.filter((o) => o.mechanic_id === m.id) }));
      const free = data.value.orders.filter((o) => !o.mechanic_id);
      if (free.length) cols.push({ key: 'free', mech: null, orders: free });
      return cols;
    });
    const totals = computed(() => {
      const o = data.value?.orders || [];
      return { count: o.length, over: o.filter((x) => level(live(x.comparable, x.rate), x.planned) === 'over').length, active: (data.value?.mechanics || []).filter((m) => m.current).length };
    });
    const timeNow = computed(() => new Date(now.value).toLocaleTimeString('fr-LU', { hour: '2-digit', minute: '2-digit' }));
    // « Jeudi 17 décembre » : majuscule au jour seulement
    const dateNow = computed(() => { const t = new Date(now.value).toLocaleDateString('fr-LU', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); });

    // Colonnes trop longues pour l'écran : défilement lent, pause en haut et en bas
    const bodies = new Map();
    const setBody = (key) => (el) => { if (el) bodies.set(key, el); else bodies.delete(key); };
    const scrollState = new Map();
    function resetScroll() { for (const [k, el] of bodies) if (el.scrollHeight <= el.clientHeight + 4) { el.scrollTop = 0; scrollState.delete(k); } }
    const stepScroll = () => {
      const t = Date.now();
      for (const [k, el] of bodies) {
        if (el.scrollHeight <= el.clientHeight + 4) continue;
        const s = scrollState.get(k) || { wait: t + 4000 };
        scrollState.set(k, s);
        if (t < s.wait) continue;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) { s.wait = t + 5000; s.top = true; continue; }
        if (s.top) { el.scrollTop = 0; s.top = false; s.wait = t + 4000; continue; }
        el.scrollTop += 1;
      }
    };

    // L'écran de la télévision ne doit pas se mettre en veille
    let lock = null;
    const keepAwake = async () => { try { if ('wakeLock' in navigator && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen'); } catch { /* non disponible */ } };
    const onVisible = () => { if (document.visibilityState === 'visible') { keepAwake(); load(); } };

    onMounted(() => {
      load(); keepAwake();
      timers = [setInterval(load, REFRESH), setInterval(() => { now.value = Date.now(); }, 1000), setInterval(stepScroll, 40)];
      document.addEventListener('visibilitychange', onVisible);
    });
    onUnmounted(() => { timers.forEach(clearInterval); document.removeEventListener('visibilitychange', onVisible); lock?.release?.(); });

    const fullscreen = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.(); };
    return { data, error, columns, totals, timeNow, dateNow, live, level, width, hm, clock, STATUS, setBody, fullscreen };
  },
  template: `
  <div class="screen" @dblclick="fullscreen">
    <header class="top">
      <div class="brand"><img v-if="data?.garage.logo" :src="data.garage.logo" alt=""><span>{{ data?.garage.name || 'Atelier' }}</span></div>
      <div class="kpis" v-if="data">
        <span><b>{{ totals.count }}</b> OR</span>
        <span><b>{{ totals.active }}</b> en travail</span>
        <span :class="{ bad: totals.over }"><b>{{ totals.over }}</b> en dépassement</span>
      </div>
      <div class="legend"><i class="ok"></i>dans le temps <i class="warn"></i>plus de 80 % <i class="over"></i>temps dépassé</div>
      <div class="clock"><b>{{ timeNow }}</b><span>{{ dateNow }}</span></div>
    </header>
    <div v-if="error" class="error">{{ error }}</div>
    <main v-if="data" class="cols" :style="{ '--n': Math.max(columns.length, 1) }">
      <div v-if="!columns.length" class="empty">Aucun mécanicien ni ordre de réparation en cours.</div>
      <section v-for="c in columns" :key="c.key" class="col" :style="{ '--c': c.mech?.color || '#64748b' }">
        <div class="col-head">
          <div class="who"><span class="dot" :class="{ on: c.mech?.present }"></span><b>{{ c.mech ? c.mech.name : 'À attribuer' }}</b>
            <span v-if="c.mech" class="pres">{{ c.mech.present ? 'présent' : 'absent' }}</span><span class="count">{{ c.orders.length }}</span></div>
          <div v-if="c.mech?.current" class="now" :class="level(live(c.mech.current.spent, c.mech.current.rate), c.mech.current.planned)">
            <div class="now-l"><span class="pulse"></span>{{ c.mech.current.number }} <span class="plate" v-if="c.mech.current.plate">{{ c.mech.current.plate }}</span></div>
            <div class="now-t">{{ c.mech.current.line || 'Travail sur l’OR' }}</div>
            <div class="now-h"><b>{{ hm(live(c.mech.current.spent, c.mech.current.rate)) }}</b><template v-if="c.mech.current.planned"> / {{ hm(c.mech.current.planned) }}</template><span v-else class="muted"> · sans temps prévu</span></div>
            <div v-if="c.mech.current.planned" class="bar"><div :style="{ width: width(live(c.mech.current.spent, c.mech.current.rate), c.mech.current.planned) }"></div></div>
          </div>
          <div v-else-if="c.mech" class="now idle">{{ c.mech.present ? 'Pas de chrono en cours' : '—' }}</div>
          <div v-if="c.mech?.appointments.length" class="slots">
            <span v-for="a in c.mech.appointments" class="slot" :title="a.title || ''"><b>{{ clock(a.start) }}–{{ clock(a.end) }}</b> {{ a.plate || a.make || a.title || 'RDV' }}</span>
          </div>
        </div>
        <div class="col-body" :ref="setBody(c.key)">
          <article v-for="o in c.orders" :key="o.id" class="card" :class="['st-' + o.status, level(live(o.comparable, o.rate), o.planned)]">
            <div class="card-top">
              <b class="num">{{ o.number }}</b><span class="plate" v-if="o.plate">{{ o.plate }}</span>
              <span class="status">{{ STATUS[o.status] || o.status }}</span>
            </div>
            <div class="veh">{{ [o.make, o.model].filter(Boolean).join(' ') || '—' }}
              <span v-if="o.promised_at" :class="{ late: o.late }"> · promis {{ clock(o.promised_at) }}</span>
              <span v-if="o.workers.length" class="on"> · {{ o.workers.join(', ') }}</span></div>
            <div class="total">
              <span class="lbl">Temps</span>
              <b class="spent">{{ hm(live(o.comparable, o.rate)) }}</b>
              <span class="planned" v-if="o.planned">/ {{ hm(o.planned) }} prévu</span><span v-else class="planned">pas de temps prévu</span>
              <span v-if="o.planned && level(live(o.comparable, o.rate), o.planned) === 'over'" class="overby">+{{ hm(live(o.comparable, o.rate) - o.planned) }}</span>
              <span v-else-if="o.planned" class="left">reste {{ hm(o.planned - live(o.comparable, o.rate)) }}</span>
            </div>
            <div v-if="o.planned" class="bar big"><div :style="{ width: width(live(o.comparable, o.rate), o.planned) }"></div></div>
            <ul class="jobs" v-if="o.interventions.length">
              <li v-for="i in o.interventions" :key="i.id" :class="[level(live(i.spent, i.active), i.planned), { done: i.done, act: i.active }]">
                <span class="mark">{{ i.done ? '✓' : i.active ? '▶' : '•' }}</span>
                <span class="d">{{ i.description || 'Intervention' }}</span>
                <span class="h">{{ hm(live(i.spent, i.active)) }}<template v-if="i.planned"> / {{ hm(i.planned) }}</template></span>
                <span v-if="i.planned" class="bar thin"><span :style="{ width: width(live(i.spent, i.active), i.planned) }"></span></span>
              </li>
            </ul>
            <div v-if="o.general.spent > 0" class="gen">Autre travail sur l’OR : {{ hm(live(o.general.spent, o.general.active)) }}</div>
          </article>
          <div v-if="!c.orders.length" class="none">Aucun OR attribué</div>
        </div>
      </section>
    </main>
    <div v-else-if="!error" class="loading">Chargement…</div>
  </div>`,
}).mount('#app');
