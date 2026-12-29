<script module>
  // El estante de la portada, dibujado plano. ROOMS dice dónde está cada compartimento dentro del dibujo.
  export const BOX = { x: 0, y: -90, w: 1760, h: 1050 }
  export const ROOMS = {
    sync: { x: 120, y: 80, w: 400, h: 250 }, meta: { x: 1074, y: 344, w: 406, h: 276 }, palabra: { x: 444, y: 634, w: 556, h: 256 },
    amigos: { x: 914, y: 80, w: 566, h: 250 }, anio: { x: 120, y: 344, w: 580, h: 276 }, perfil: { x: 1014, y: 634, w: 466, h: 256 },
  }
  const EXTRA = [{ x: 534, y: 80, w: 366, h: 250 }, { x: 714, y: 344, w: 346, h: 276 }, { x: 120, y: 634, w: 310, h: 256 }]
</script>
<script>
  import { hash } from '../lib/format.js'
  /** sent: libros ya sincronizados. year: libros que caben en el año. plano: solo la silueta, para el minimapa. */
  let { sent = 1, year = 16, plano = false, children } = $props()
  const N = '#1f3a5f', DEEP = '#0f2440', O = '#eb6625', C = [N, '#3a5f88', '#8fb0cb', '#c4d6e6', O, '#f4b48e', '#fff', '#5f7f9f', DEEP]
  const T = ['Don Quijote', 'Niebla', 'Emma', 'Drácula', 'Marianela', 'Frankenstein', 'Moby Dick', 'Doña Bárbara', 'Persuasión', 'Azul', 'María', 'La Regenta', 'Martín Rivas', 'Ivanhoe', 'Walden', 'Tristana', 'La vorágine', 'Mujercitas', 'Cándido', 'Germinal', 'Jane Eyre', 'Oliver Twist', 'El Lazarillo', 'La Celestina']
  const ink = c => ['#c4d6e6', '#f4b48e', '#fff', '#8fb0cb', O].includes(c) ? DEEP : '#fff'
  const row = (x, end, floor, tall, seed) => { const out = []; for (let i = 0; ; i++) { const h = hash(seed + i), w = 17 + h % 13; if (x + w > end) return out; let c = C[(h >>> 5) % C.length]; if (c === out.at(-1)?.c) c = C[((h >>> 5) + 3) % C.length]; const hh = tall * (.7 + (h >>> 9) % 30 / 100); out.push({ x, w, h: hh, y: floor - hh, c, t: T[(h >>> 14) % T.length], d: (h >>> 3) % 4 }); x += w + 1.5 } }
  const flat = (cx, floor, n, seed, wide = 128) => Array.from({ length: n }, (_, i) => { const h = hash(seed + i), w = wide - h % 22; return { x: cx - w / 2 + (h >>> 6) % 9 - 4, y: floor - 17 * (i + 1), w, c: C[(h >>> 4) % C.length] } })
  const cal = Array.from({ length: 26 * 9 }, (_, i) => { const h = hash('n' + i * 7), on = h % 100 < 32 + i / 234 * 60; return { x: 148 + (i % 26) * 20.4, y: 418 + Math.floor(i / 26) * 20.4, c: on ? ['#f9cdb3', '#f4a273', O, O][(h >>> 7) % 4] : '#e4ecf3' } })
  const goal = Array.from({ length: 49 }, (_, i) => ({ c: C[(i * 5 + (i >> 2)) % C.length], h: 130 + hash('m' + i) % 66, t: T[i % T.length] })), gw = $derived(Math.min(21, 290 / Math.max(1, year)))
  const PAL = [['#f4b48e', N, 3, 1010], ['#f9cdb3', O, 5, 1196], ['#c98a63', '#3a5f88', 2, 1384]], NEW = [O, '#8fb0cb', N, '#f4b48e']
</script>
{#snippet book(b, name = true)}<rect x={b.x} y={b.y} width={b.w} height={b.h} fill={b.c} rx="1.5" />{#if b.d === 1}<rect x={b.x} y={b.y + 8} width={b.w} height="5" fill={ink(b.c)} opacity=".5" />{:else if b.d === 2}<rect x={b.x} y={b.y + b.h - 18} width={b.w} height="8" fill={ink(b.c)} opacity=".4" />{/if}{#if name && b.w > 18}<text transform="translate({b.x + b.w / 2 + 3.7} {b.y + b.h - 24}) rotate(-90)" fill={ink(b.c)}>{b.t}</text>{/if}{/snippet}
{#snippet pile(l)}{#each l as b}<rect x={b.x} y={b.y} width={b.w} height="16" fill={b.c} rx="2" /><path d="M{b.x + 9} {b.y}v16" stroke={ink(b.c)} stroke-width="2.5" opacity=".45" />{/each}{/snippet}
{#snippet shot(x, y, w, h, cols, max)}<rect {x} {y} width={w} height={h} rx="7" fill={DEEP} /><rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} rx="2" fill="#fff" />{@const cw = (w - 12 - 7 * (cols + 1)) / cols}{#each Array(max) as _, i}<rect class={{ nuevo: i < sent }} x={x + 13 + i % cols * (cw + 7)} y={y + 13 + Math.floor(i / cols) * (cw * 1.45 + 7)} width={cw} height={cw * 1.45} rx="1.5" fill={i < sent ? NEW[i] : '#e4ecf3'} />{/each}{/snippet}

<svg viewBox="{BOX.x} {BOX.y} {BOX.w} {BOX.h}" aria-hidden="true" class={{ plano }}>
  {#if plano}<path fill="currentColor" d="M106 66H1494V904H1470V950H1430V904H170V950H130V904H106Z" />{@render children?.()}
  {:else}
    <!-- arriba: un gato, una planta y unos libros apilados -->
    {@render pile(flat(250, 66, 3, 'top', 150))}<g fill={DEEP}><ellipse cx="640" cy="42" rx="62" ry="25" /><circle cx="588" cy="30" r="22" /><path d="M570 18l2 -20l15 11zM592 9l15 -11l2 20z" /><path d="M698 50q34 8 30 -18" fill="none" stroke={DEEP} stroke-width="11" stroke-linecap="round" /></g><path d="M578 32q4 4 8 0M592 32q4 4 8 0" stroke="#c4d6e6" stroke-width="2" fill="none" />
    <path d="M1310 66l-8 -44h76l-8 44z" fill={O} /><g fill="#3a5f88"><path d="M1340 24q-52 -20 -46 -78q48 14 46 78z" /><path d="M1340 24q52 -20 46 -78q-48 14 -46 78z" fill="#5f7f9f" /><path d="M1340 24q-20 -52 0 -104q20 52 0 104z" fill={N} /></g>
    <!-- lámpara de pie -->
    <path d="M1628 950V330" stroke={N} stroke-width="9" /><path d="M1580 950h96v-8q-48 -16 -96 0z" fill={N} /><path d="M1586 330h84l30 92h-144z" fill={O} /><path d="M1556 422h144l56 528h-256z" fill="#fbe3d3" opacity=".5" />
    <path d="M106 66H1494V904H1470V950H1430V904H170V950H130V904H106Z" fill={N} />
    {#each [...Object.values(ROOMS), ...EXTRA] as r, i}<rect x={r.x} y={r.y} width={r.w} height={r.h} fill={['#f5f8fa', '#e4ecf3', '#dbe6f0'][i % 3]} /><rect x={r.x} y={r.y} width={r.w} height="9" fill={DEEP} opacity=".1" />{/each}

    <!-- en todas partes -->
    {@render shot(146, 220, 58, 110, 2, 4)}{@render shot(226, 190, 178, 122, 4, 4)}<path d="M212 312h206l10 18h-226z" fill="#8fb0cb" />{@render shot(434, 210, 72, 120, 2, 4)}<path d="M175 190q48 -76 128 -30M330 152q92 -34 136 34" fill="none" stroke={O} stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round" />
    <!-- relleno: libros y globo -->
    {#each row(550, 762, 330, 206, 'a') as b}{@render book(b)}{/each}<circle cx="832" cy="256" r="46" fill="#8fb0cb" /><path d="M800 236q18 -24 40 -14q-4 20 -20 22q-4 18 -18 12zM842 268q22 -12 32 4q-10 22 -26 22z" fill={N} /><path d="M800 212a56 56 0 1 0 76 78M838 312v10" fill="none" stroke={O} stroke-width="5" /><path d="M806 330q30 -20 62 0z" fill={O} />
    <!-- amigos, cada quien sobre lo que lleva leído -->
    {#each PAL as [skin, wear, n, x], i}{@render pile(flat(x, 330, n, 'p' + i, 140))}{@const y = 330 - n * 17}<g transform="translate({x} {y})"><path d="M-26 0v-44q0 -24 26 -24t26 24v44z" fill={wear} /><path d="M-22 -8h44v14q0 6 -6 6h-32q-6 0 -6 -6z" fill={wear} /><path d="M-15 8v20M15 8v20" stroke={skin} stroke-width="10" stroke-linecap="round" /><circle cy="-84" r="22" fill={skin} />{#if i === 0}<path d="M-24 -82q-2 -30 24 -30t24 30q-10 -14 -24 -14t-24 14z" fill={DEEP} />{:else if i === 1}<path d="M-26 -62q-6 -50 26 -50t26 50q-6 -4 -8 -22q-18 -2 -26 -12q-6 12 -10 14q-2 16 -8 20z" fill={N} />{:else}<path d="M-24 -90h48q-2 -22 -24 -22t-24 22zM-24 -90h62v5h-62z" fill={O} />{/if}<path d="M-8 -84v3M8 -84v3" stroke={DEEP} stroke-width="3.5" stroke-linecap="round" /><path d="M-24 -40l24 6l24 -6v26l-24 6l-24 -6z" fill="#fff" stroke="#c4d6e6" stroke-width="2" /><path d="M0 -34v26" stroke="#c4d6e6" stroke-width="2" /></g>{/each}
    <!-- un año de lectura -->
    <text class="g" x="148" y="392" fill={N}>Un año leyendo</text>{#each cal as c}<rect x={c.x} y={c.y} width="17" height="17" rx="3" fill={c.c} />{/each}
    <!-- relleno: el sillón -->
    <circle cx="960" cy="430" r="40" fill="#f9cdb3" /><path d="M960 344v46M932 404q28 -34 56 0z" stroke={N} stroke-width="4" fill={N} /><path d="M776 520q0 -74 74 -74t74 74v54h-148z" fill="#3a5f88" /><path d="M752 540q0 -20 20 -20t20 20v24h116v-24q0 -20 20 -20t20 20v64h-196z" fill={N} /><path d="M768 604v16M932 604v16" stroke={DEEP} stroke-width="9" /><path d="M800 544h100v20h-100z" fill={O} />{@render pile(flat(1012, 620, 3, 'sil', 76))}
    <!-- la meta -->
    <path d="M1092 440h66v10h-66zM1092 610h66v10h-66z" fill={O} /><path d="M1100 450h50q0 48 -20 80q20 32 20 80h-50q0 -48 20 -80q-20 -32 -20 -80z" fill="#fff" stroke="#8fb0cb" stroke-width="3" /><path d="M1106 610q2 -34 19 -46q17 12 19 46zM1108 480h34q-4 26 -17 42q-13 -16 -17 -42z" fill={O} />
    {#each goal as b, i}<g class={['libro', { fuera: i >= year }]} style:--i={i % 12} style:transform="translate({1176 + Math.min(i, year) * gw}px, {i < year ? 0 : -60}px)"><rect y={620 - b.h} width={Math.max(3, gw - 1.5)} height={b.h} fill={b.c} rx="1.5" />{#if gw > 14}<text transform="translate({gw / 2 + 3} 598) rotate(-90)" fill={ink(b.c)}>{b.t}</text>{/if}</g>{/each}
    <!-- relleno: cajas y taza -->
    <rect x="142" y="790" width="124" height="100" fill="#8fb0cb" /><rect x="176" y="816" width="56" height="20" fill="#fff" /><rect x="142" y="702" width="124" height="84" fill="#5f7f9f" /><rect x="176" y="722" width="56" height="20" fill="#fff" />{@render pile(flat(348, 890, 5, 'caj', 120))}<path d="M322 765h48v28q0 12 -12 12h-24q-12 0 -12 -12z" fill={O} /><path d="M370 773q16 0 14 12t-16 10" fill="none" stroke={O} stroke-width="5" /><path d="M338 756q-6 -10 0 -18t0 -18M354 756q-6 -10 0 -18t0 -18" stroke="#c4d6e6" stroke-width="4" fill="none" stroke-linecap="round" />
    <!-- diccionario: un libro abierto -->
    <path d="M520 890v-10l202 -8l202 8v10z" fill={O} /><path d="M722 700q-96 -36 -196 -8v184q104 -22 196 8zM722 700q96 -36 196 -8v184q-104 -22 -196 8z" fill="#fff" stroke="#c4d6e6" stroke-width="2.5" /><g fill="#c4d6e6">{#each Array(8) as _, i}{#each [0, 1] as s}<rect x={s ? 746 : 548} y={712 + i * 18 + (s ? 0 : 0)} width={i === 7 ? 80 : 150 - (i * 37 + s * 23) % 26} height="6" rx="3" />{/each}{/each}</g><rect x="600" y="743" width="74" height="17" rx="4" fill="#f4b48e" /><rect x="760" y="655" width="196" height="66" rx="8" fill={N} /><path d="M790 720l-120 24l146 -24z" fill={N} /><text class="g" x="778" y="684" fill="#fff">astillero</text><rect x="778" y="696" width="150" height="6" rx="3" fill="#8fb0cb" />
    {#each row(456, 508, 890, 190, 'd') as b}{@render book(b)}{/each}{#each row(940, 992, 890, 150, 'dd') as b}{@render book(b)}{/each}
    <!-- tu perfil: el que lees, de frente, y los leídos de canto -->
    <rect x="1036" y="746" width="98" height="144" rx="2" fill={O} /><circle cx="1085" cy="850" r="30" fill={N} /><rect x="1050" y="764" width="66" height="9" fill="#fff" /><rect x="1050" y="780" width="44" height="9" fill="#fff" /><path d="M1112 738h14v44l-7 -8l-7 8z" fill={DEEP} />{#each row(1152, 1470, 890, 212, 'leid') as b}{@render book(b)}{/each}
  {/if}
</svg>
<style>
  svg { display: block; width: 100%; height: auto; } text { font: 600 10px var(--body); letter-spacing: 0; } .g { font: 650 21px var(--body); }
  .libro { transition: transform .7s var(--out), opacity .4s; transition-delay: calc(var(--i) * 18ms); } .fuera { opacity: 0; } .nuevo { transition: fill .5s .1s; }
</style>
