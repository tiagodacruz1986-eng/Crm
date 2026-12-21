// Écran de l'atelier (télévision).
// En haut : les mécaniciens (photo, présent ou non, ce qu'ils pointent en ce moment, chrono contre le temps prévu).
// En dessous : les OR en Kanban — Assigné, En réparation, En attente, À facturer — avec le logo de la marque, le mécanicien,
// l'étape du suivi (Véhicule reçu → Prêt) et le temps passé / prévu, intervention par intervention.
// Ouvert par un lien secret (ecran.html?t=…), sans compte, en lecture seule. Rafraîchi toutes les 15 secondes ;
// entre deux rafraîchissements, les chronos en cours continuent de tourner à l'écran.
import { createApp, ref, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { BrandLogo, loadBrands } from './brands.js';

const token = new URLSearchParams(location.search).get('t') || '';

// Thème : « sombre » (par défaut, conseillé dans un atelier), « clair » ou « auto » (suit le réglage de la télévision).
// Choisi dans le lien (&theme=clair) ou avec le bouton en haut de l'écran ; le choix est gardé dans le lien et sur l'appareil.
const THEMES = { sombre: 'Sombre', clair: 'Clair', auto: 'Automatique' };
const dark = window.matchMedia('(prefers-color-scheme: dark)');
const savedTheme = () => { const q = new URLSearchParams(location.search).get('theme'); if (THEMES[q]) return q; try { const l = localStorage.getItem('ecran-theme'); if (THEMES[l]) return l; } catch {} return 'sombre'; };
function applyTheme(mode) {
  const t = mode === 'clair' || (mode === 'auto' && !dark.matches) ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#e7ecf3' : '#0b1220');
}
applyTheme(savedTheme());
const REFRESH = 15000;

const hm = (h) => { const m = Math.max(0, Math.round((Number(h) || 0) * 60)); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
const clock = (v) => (v ? String(v).replace(' ', 'T').slice(11, 16) : '');
const COLS = [
  { key: 'open', label: 'Assigné', hint: 'à commencer' },
  { key: 'in_progress', label: 'En réparation', hint: 'travail en cours' },
  { key: 'waiting_parts', label: 'En attente', hint: 'pièces, accord du client…' },
  { key: 'done', label: 'À facturer', hint: 'terminé aujourd’hui' },
];
const STAGES = [
  ['received', 'Véhicule reçu'], ['diagnosis', 'Diagnostic'], ['approval', 'Accord client'], ['parts', 'Pièces'],
  ['repair', 'Réparation'], ['quality', 'Contrôle qualité'], ['ready', 'Prêt'],
];

createApp({
  components: { BrandLogo },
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

    const mechById = computed(() => new Map((data.value?.mechanics || []).map((m) => [m.id, m])));
    const photo = (m) => (m?.photo_version ? `/ecran-api/${encodeURIComponent(token)}/photo/${m.id}?v=${m.photo_version}` : null);
    const columns = computed(() => COLS.map((c) => ({ ...c, orders: (data.value?.orders || []).filter((o) => o.status === c.key) })));
    // Qui travaille sur l'OR en ce moment : « en travail » pour le mécanicien de l'OR, le nom des autres venus aider
    const workingLabel = (o) => {
      const own = mechById.value.get(o.mechanic_id)?.name;
      const others = o.workers.filter((w) => w !== own);
      return [o.workers.includes(own) ? 'en travail' : '', others.length ? (o.workers.includes(own) ? '+ ' : '') + others.join(', ') : ''].filter(Boolean).join(' ');
    };
    // Date de livraison de l'OR : aujourd'hui, demain, ou le jour ; en retard / bientôt en couleur
    const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const delivery = (o) => {
      if (!o.promised_at) return { level: 'none', text: 'pas de date fixée', tag: '' };
      const at = new Date(String(o.promised_at).replace(' ', 'T'));
      if (Number.isNaN(at.getTime())) return { level: 'none', text: 'pas de date fixée', tag: '' };
      const t = new Date(now.value), tomorrow = new Date(t); tomorrow.setDate(t.getDate() + 1);
      const hasTime = String(o.promised_at).length > 10;
      const hour = hasTime ? ' ' + clock(o.promised_at) : '';
      const day = dayKey(at) === dayKey(t) ? 'aujourd’hui' : dayKey(at) === dayKey(tomorrow) ? 'demain'
        : at.toLocaleDateString('fr-LU', { weekday: 'short', day: 'numeric', month: 'short' });
      const text = day + hour;
      if (o.status === 'done') return { level: 'ok', text, tag: 'prêt' };
      const left = (at - t) / 3.6e6;
      if ((hasTime && left < 0) || (!hasTime && dayKey(at) < dayKey(t))) return { level: 'late', text, tag: 'en retard' + (left <= -24 ? ' de ' + Math.floor(-left / 24) + ' j' : hasTime ? ' de ' + hm(-left) : '') };
      if (hasTime && left <= 2) return { level: 'soon', text, tag: 'dans ' + hm(left) };
      return { level: dayKey(at) === dayKey(t) ? 'today' : 'later', text, tag: '' };
    };
    const stageIdx = (o) => Math.max(0, STAGES.findIndex(([k]) => k === o.stage));
    const totals = computed(() => {
      const o = data.value?.orders || [];
      return { count: o.length, over: o.filter((x) => level(live(x.comparable, x.rate), x.planned) === 'over').length,
        active: (data.value?.mechanics || []).filter((m) => m.current).length, free: o.filter((x) => !x.mechanic_id && x.status !== 'done').length,
        late: o.filter((x) => delivery(x).level === 'late').length, today: o.filter((x) => x.status !== 'done' && ['today', 'soon', 'late'].includes(delivery(x).level) && delivery(x).text.startsWith('aujourd')).length };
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
    const onVisible = () => { if (document.visibilityState === 'visible') { keepAwake(); load(); loadBrands(true); } };

    onMounted(() => {
      load(); loadBrands(); keepAwake();
      timers = [setInterval(load, REFRESH), setInterval(() => { now.value = Date.now(); }, 1000), setInterval(stepScroll, 40), setInterval(() => loadBrands(true), 10 * 60000)];
      document.addEventListener('visibilitychange', onVisible);
    });
    onUnmounted(() => { timers.forEach(clearInterval); document.removeEventListener('visibilitychange', onVisible); lock?.release?.(); });

    const theme = ref(savedTheme());
    const nextTheme = () => {
      const keys = Object.keys(THEMES);
      theme.value = keys[(keys.indexOf(theme.value) + 1) % keys.length];
      applyTheme(theme.value);
      try { localStorage.setItem('ecran-theme', theme.value); } catch {}
      const u = new URL(location.href); u.searchParams.set('theme', theme.value); history.replaceState(null, '', u);
    };
    dark.addEventListener?.('change', () => applyTheme(theme.value));
    const fullscreen = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.(); };
    return { data, error, columns, totals, timeNow, dateNow, live, level, width, hm, clock, setBody, fullscreen, mechById, photo, STAGES, stageIdx, workingLabel, delivery, theme, nextTheme, THEMES };
  },
  template: `
  <div class="screen" @dblclick="fullscreen">
    <header class="top">
      <div class="brand"><img v-if="data?.garage.logo" :src="data.garage.logo" alt=""><span>{{ data?.garage.name || 'Atelier' }}</span></div>
      <div class="kpis" v-if="data">
        <span><b>{{ totals.count }}</b> OR</span>
        <span><b>{{ totals.active }}</b> en travail</span>
        <span :class="{ warnk: totals.free }"><b>{{ totals.free }}</b> à attribuer</span>
        <span><b>{{ totals.today }}</b> à livrer aujourd’hui</span>
        <span :class="{ bad: totals.late }"><b>{{ totals.late }}</b> livraison en retard</span>
        <span :class="{ bad: totals.over }"><b>{{ totals.over }}</b> en dépassement</span>
      </div>
      <div class="legend"><i class="ok"></i>dans le temps <i class="warn"></i>plus de 80 % <i class="over"></i>temps dépassé</div>
      <button class="theme-btn" @click.stop="nextTheme" @dblclick.stop title="Changer de thème">{{ theme === 'clair' ? '☀️' : theme === 'auto' ? '🌓' : '🌙' }} {{ THEMES[theme] }}</button>
      <div class="clock"><b>{{ timeNow }}</b><span>{{ dateNow }}</span></div>
    </header>
    <div v-if="error" class="error">{{ error }}</div>

    <template v-if="data">
      <!-- Les mécaniciens : photo, présence, chrono en cours -->
      <section class="team" v-if="data.mechanics.length">
        <div v-for="m in data.mechanics" :key="m.id" class="mech" :class="[m.current ? level(live(m.current.spent, m.current.rate), m.current.planned) : 'idle', { away: !m.present }]" :style="{ '--c': m.color || '#64748b' }">
          <div class="face">
            <img v-if="photo(m)" :src="photo(m)" alt="">
            <span v-else class="initial">{{ m.name[0] }}</span>
            <i class="dot" :class="{ on: m.present }"></i>
          </div>
          <div class="mech-info">
            <div class="mech-name"><b>{{ m.name }}</b><span>{{ m.present ? (m.current ? 'en travail' : 'présent') : 'absent' }}</span></div>
            <template v-if="m.current">
              <div class="mech-job"><span class="pulse"></span>{{ m.current.number }} <span class="plate" v-if="m.current.plate">{{ m.current.plate }}</span> · {{ m.current.line || 'travail sur l’OR' }}</div>
              <div class="mech-time"><b>{{ hm(live(m.current.spent, m.current.rate)) }}</b><template v-if="m.current.planned"> / {{ hm(m.current.planned) }}</template><span v-else class="muted"> · sans temps prévu</span></div>
              <div v-if="m.current.planned" class="bar"><div :style="{ width: width(live(m.current.spent, m.current.rate), m.current.planned) }"></div></div>
            </template>
            <div v-else class="mech-job muted">{{ m.present ? 'Pas de chrono en cours' : '—' }}</div>
            <div v-if="m.appointments.length" class="slots"><span v-for="a in m.appointments" class="slot"><b>{{ clock(a.start) }}</b> {{ a.plate || a.make || a.title || 'RDV' }}</span></div>
          </div>
        </div>
      </section>

      <!-- Les OR en Kanban -->
      <main class="cols">
        <section v-for="c in columns" :key="c.key" class="col" :class="'c-' + c.key">
          <div class="col-head"><b>{{ c.label }}</b><span class="hint">{{ c.hint }}</span><span class="count">{{ c.orders.length }}</span></div>
          <div class="col-body" :ref="setBody(c.key)">
            <article v-for="o in c.orders" :key="o.id" class="card" :class="level(live(o.comparable, o.rate), o.planned)">
              <div class="card-top">
                <BrandLogo :make="o.make" :size="62"/>
                <div class="ident">
                  <div><b class="num">{{ o.number }}</b> <span class="plate" v-if="o.plate">{{ o.plate }}</span></div>
                  <div class="veh"><span class="make">{{ o.make || '' }}</span> {{ o.model || '' }}<template v-if="!o.make && !o.model">—</template></div>
                </div>
              </div>
              <div class="delivery" :class="'dl-' + delivery(o).level">
                <span class="dl-l">Livraison</span>
                <b>{{ delivery(o).text }}</b>
                <span v-if="delivery(o).tag" class="dl-tag">{{ delivery(o).tag }}</span>
              </div>
              <div class="who-row">
                <template v-if="mechById.get(o.mechanic_id)">
                  <img v-if="photo(mechById.get(o.mechanic_id))" class="mini-face" :src="photo(mechById.get(o.mechanic_id))" alt="">
                  <span v-else class="mini-face initial" :style="{ background: mechById.get(o.mechanic_id).color }">{{ mechById.get(o.mechanic_id).name[0] }}</span>
                  <span class="mname">{{ mechById.get(o.mechanic_id).name }}</span>
                </template>
                <span v-else class="unassigned">À attribuer</span>
                <span v-if="o.workers.length" class="on"><span class="pulse"></span>{{ workingLabel(o) }}</span>
              </div>
              <div class="stage">
                <div class="steps"><i v-for="(s, i) in STAGES" :key="s[0]" :class="{ done: i < stageIdx(o), cur: i === stageIdx(o) }"></i></div>
                <span class="stage-l">{{ STAGES[stageIdx(o)][1] }} <span class="muted">· étape {{ stageIdx(o) + 1 }}/{{ STAGES.length }}</span></span>
              </div>
              <div class="total">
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
            <div v-if="!c.orders.length" class="none">—</div>
          </div>
        </section>
      </main>
    </template>
    <div v-else-if="!error" class="loading">Chargement…</div>
  </div>`,
}).mount('#app');
