<script>
  // Lo que acompaña a los libros. Algunos sirven para algo: el reloj da la hora y la lámpara cambia la luz.
  let { name, size = 1, value = 0, lit = false, onclick, label = '' } = $props()
  const uid = $props.id()
  let awake = $state(false), t, now = $state(new Date())
  const pet = () => { clearTimeout(t); awake = true; navigator.vibrate?.([18, 40, 18, 40, 18]); t = setTimeout(() => awake = false, 2600) }
  $effect(() => { if (name !== 'reloj') return; const i = setInterval(() => now = new Date(), 20000); return () => clearInterval(i) })
  $effect(() => () => clearTimeout(t))
  const W = { planta: 118, taza: 74, gato: 168, globo: 104, reloj: 112, cactus: 74, lampara: 170, arena: 108, tomos: 372 }
  const V = { planta: '0 0 118 160', taza: '0 0 74 92', gato: '0 0 168 96', globo: '0 0 104 140', reloj: '0 0 112 112', cactus: '0 0 74 120', lampara: '0 0 170 230', arena: '0 0 108 168', tomos: '0 -14 372 136' }
  const hoja = (x, y, a, s = 1) => `translate(${x} ${y}) rotate(${a}) scale(${s})`
  const v = $derived(Math.max(0, Math.min(1, value)))
</script>
{#snippet art()}
<svg viewBox={V[name]} style:width="{W[name] * size}px" aria-hidden="true" class={[name, { awake, lit }]}>
  {#if name === 'planta'}
    {#each [[58, 96, -8, 1.25], [50, 98, -52, 1.05], [68, 98, 46, 1.1], [54, 100, -84, .8], [66, 100, 78, .85], [60, 92, 20, 1]] as [x, y, a, s], i}<path transform={hoja(x, y, a, s)} d="M0 0C-17 -18 -17 -44 0 -66C17 -44 17 -18 0 0Z" fill={i % 2 ? '#4f7a4a' : '#3c6440'} /><path transform={hoja(x, y, a, s)} d="M0 0V-54" stroke="#8fb07a" stroke-width="1.4" />{/each}
    <path d="M28 98H90L82 160H36Z" fill="#c2674a" /><path d="M64 98H90L82 160H64Z" fill="#a4523a" /><path d="M24 92H94V106H24Z" fill="#d07a59" /><path d="M64 92H94V106H64Z" fill="#b3603f" />
  {:else if name === 'cactus'}
    <path d="M37 90V34" stroke="#4d7a55" stroke-width="22" stroke-linecap="round" /><path d="M37 66H18V48M37 58H57V38" stroke="#4d7a55" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none" /><path d="M33 86V30M41 86V30" stroke="#7ba476" stroke-width="1.5" stroke-dasharray="3 5" /><circle cx="37" cy="21" r="6" fill="#e59a8a" /><path d="M16 84H58L53 120H21Z" fill="#e4d6b4" /><path d="M40 84H58L53 120H40Z" fill="#c9b88f" /><path d="M18 96H56" stroke="#a5432f" stroke-width="4" />
  {:else if name === 'taza'}
    <g class="vapor" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"><path d="M22 34c-6 -8 6 -12 0 -22" /><path d="M36 32c-6 -9 6 -14 0 -26" /></g>
    <path d="M52 52h8a11 11 0 0 1 0 24h-10" fill="none" stroke="#e9dfc8" stroke-width="6" /><path d="M6 42H54V70A20 20 0 0 1 34 90H26A20 20 0 0 1 6 70Z" fill="#f4ecd8" /><path d="M34 42H54V70A20 20 0 0 1 34 90Z" fill="#d9ccaf" /><path d="M6 54H54V60H6Z" fill="#3f7f78" /><path d="M2 88H58V92H2Z" fill="#cbbd9d" />
  {:else if name === 'gato'}
    <path class="cola" d="M150 86C166 78 160 58 148 60" fill="none" stroke="#3a3230" stroke-width="11" stroke-linecap="round" />
    <g class="lomo"><path d="M30 96C24 60 56 34 96 36C136 38 158 62 154 96Z" fill="#4a403d" /><path d="M90 36c4 10 2 18 -4 24M108 38c4 9 3 17 -2 23M125 45c3 8 2 14 -3 19" stroke="#342c2a" stroke-width="5" stroke-linecap="round" fill="none" /></g>
    <path d="M12 58L14 32L31 43ZM58 58L58 32L41 43Z" fill="#4a403d" /><path d="M18 48L18 39L26 44ZM54 48L54 39L46 44Z" fill="#c98b7d" /><ellipse cx="36" cy="64" rx="27" ry="23" fill="#554a46" /><ellipse cx="36" cy="75" rx="13" ry="9" fill="#e8dccb" /><path d="M32.500 69h7l-3.500 4z" fill="#c98b7d" />
    {#if awake}<ellipse cx="25" cy="61" rx="5" ry="6" fill="#e9c25a" /><ellipse cx="47" cy="61" rx="5" ry="6" fill="#e9c25a" /><path d="M25 56v10M47 56v10" stroke="#231c1a" stroke-width="3" stroke-linecap="round" />{:else}<path d="M20 61c3 4 7 4 10 0M42 61c3 4 7 4 10 0" stroke="#231c1a" stroke-width="2.200" fill="none" stroke-linecap="round" />{/if}
    <path d="M14 96c0 -10 22 -10 24 0zM42 96c0 -9 20 -9 22 0z" fill="#e8dccb" />
  {:else if name === 'globo'}
    <path d="M52 8A48 48 0 0 1 86 92" fill="none" stroke="#c79a45" stroke-width="5" /><circle cx="48" cy="54" r="40" fill="#5f8f96" /><path d="M20 36c10 -12 24 -8 28 -2s-8 10 -4 18s-10 14 -16 8s-14 -14 -8 -24zM56 60c8 -6 22 -2 24 6s-10 22 -18 20s-12 -20 -6 -26zM62 26c6 -4 14 2 16 8s-14 4 -16 -8z" fill="#d9c288" /><path d="M48 14A40 40 0 0 1 48 94A52 52 0 0 0 48 14Z" fill="#0b2a33" opacity=".22" /><path d="M52 98h10v24h-10z" fill="#c79a45" /><path d="M24 140c0 -14 18 -20 33 -20s33 6 33 20z" fill="#7a4d2e" />
  {:else if name === 'reloj'}
    <path d="M26 100l-8 12h12zM86 100l8 12H82z" fill="#7a4d2e" /><circle cx="56" cy="56" r="52" fill="#8d5a34" /><circle cx="56" cy="56" r="43" fill="#f6edd8" />{#each Array(12) as _, i}<path d="M56 {i % 3 ? 19 : 17}V{i % 3 ? 22 : 25}" transform="rotate({i * 30} 56 56)" stroke="#3a2a1c" stroke-width={i % 3 ? 2 : 3.5} />{/each}
    <path d="M56 58V34" transform="rotate({(now.getHours() % 12 + now.getMinutes() / 60) * 30} 56 56)" stroke="#3a2a1c" stroke-width="5" stroke-linecap="round" /><path d="M56 60V23" transform="rotate({now.getMinutes() * 6} 56 56)" stroke="#a5432f" stroke-width="3" stroke-linecap="round" /><circle cx="56" cy="56" r="4" fill="#3a2a1c" />
  {:else if name === 'lampara'}
    <defs><linearGradient id="{uid}h" x2="0" y2="1"><stop stop-color="#ffd88a" stop-opacity=".75" /><stop offset="1" stop-color="#ffd88a" stop-opacity="0" /></linearGradient></defs>
    <path class="haz" d="M42 78H128L170 222H0Z" fill="url(#{uid}h)" /><path d="M81 70h8v144h-8z" fill="#c79a45" /><path d="M86 70h3v144h-3z" fill="#8f6a26" /><path d="M46 230c0 -13 20 -18 39 -18s39 5 39 18z" fill="#c79a45" /><path d="M85 212c19 0 39 5 39 18H85z" fill="#a07a30" />
    <path class="pantalla" d="M58 14H112L140 78H30Z" /><path d="M94 14H112L140 78H104Z" fill="#000" opacity=".18" /><path d="M30 78H140V83H30Z" fill="#d9b566" /><path d="M56 10H114V15H56Z" fill="#d9b566" /><ellipse class="foco" cx="85" cy="84" rx="17" ry="7" /><g class="cadena"><path d="M112 83V118" stroke="#d9b566" stroke-width="2" stroke-dasharray="2.500 2.500" /><circle cx="112" cy="122" r="5" fill="#d9b566" /></g>
  {:else if name === 'arena'}
    <path d="M8 0H100V13H8ZM8 155H100V168H8Z" fill="#8d5a34" /><path d="M58 0H100V13H58ZM58 155H100V168H58Z" fill="#6f4426" /><path d="M16 13h5v142h-5zM87 13h5v142h-5z" fill="#a5703f" />
    <path d="M27 13H81V34C81 60 59 70 59 84C59 98 81 108 81 134V155H27V134C27 108 49 98 49 84C49 70 27 60 27 34Z" fill="#fff" opacity=".3" />
    <defs><clipPath id="{uid}a"><path d="M30 13H78V34C78 58 57 68 57 82H51C51 68 30 58 30 34Z" /></clipPath><clipPath id="{uid}b"><path d="M51 86H57C57 100 78 110 78 134V155H30V134C30 110 51 100 51 86Z" /></clipPath></defs>
    <g clip-path="url(#{uid}a)"><path class="grano" d="M20 24H90V90H20Z" style:transform="translateY({v * 60}px)" /></g><g clip-path="url(#{uid}b)"><path class="grano" d="M20 100Q54 78 90 100V170H20Z" style:transform="translateY({(1 - v) * 66}px)" /></g>
    {#if v > 0 && v < 1}<path d="M54 80V150" class="hilo" />{/if}<path d="M27 13H81V34C81 60 59 70 59 84C59 98 81 108 81 134V155H27V134C27 108 49 98 49 84C49 70 27 60 27 34Z" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2" /><path d="M34 22V36C34 46 39 53 44 58" stroke="#fff" stroke-opacity=".8" stroke-width="3" fill="none" stroke-linecap="round" />
  {:else if name === 'tomos'}
    <!-- Los tres tomos del logo, con sus hojas -->
    {#each ['var(--v1)', 'var(--v2)', 'var(--v3)'] as c, i}<g transform="translate({i * 122} 0)"><g class="tomo" style:--i={i}>{#each [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0] as k}<path transform="translate({k * 1.7} {-k * .95})" d="M0 120V0H46A44 44 0 0 1 90 44V120H62V46A18 18 0 0 0 44 28H28V120Z" fill={k === 12 || k === 0 ? c : k % 2 ? '#fbf3e2' : '#d8caad'} style:filter={k === 12 ? 'brightness(.6)' : undefined} />{/each}</g></g>{/each}
  {/if}
</svg>
{/snippet}
{#if name === 'gato'}<button class="o" onclick={pet} aria-label="Acariciar al gato">{@render art()}</button>
{:else if onclick}<button class="o" {onclick} aria-label={label}>{@render art()}</button>
{:else}<span class="o">{@render art()}</span>{/if}
<style>
  .o { display: block; line-height: 0; flex: none; } svg { height: auto; overflow: visible; max-width: none; filter: drop-shadow(.3rem 0 .4rem rgb(20 8 2 / .28)); } button { outline-offset: 6px; }
  .lomo { transform-origin: 50% 96px; animation: respira 4.6s ease-in-out infinite; } @keyframes respira { 50% { transform: scaleY(1.035); } } .cola { transform-origin: 150px 88px; transition: transform .6s var(--out); } .awake .cola { transform: rotate(-22deg); }
  .vapor { opacity: .3; } .vapor path { animation: vapor 4.5s ease-in-out infinite; } .vapor path + path { animation-delay: -2.2s; } @keyframes vapor { 0% { transform: translateY(5px); opacity: 0; } 45% { opacity: 1; } 100% { transform: translateY(-7px); opacity: 0; } }
  .haz, .foco { opacity: 0; transition: opacity .7s var(--out); } .foco { fill: #fff3cf; } .lit .haz { opacity: .62; } .lit .foco { opacity: 1; } .pantalla { fill: #2f6a58; transition: fill .7s var(--out); } .lit .pantalla { fill: #4b9576; } .cadena { transition: transform .16s var(--out); } button:active .cadena { transform: translateY(7px); }
  .grano { fill: var(--honey); transition: transform 1.1s var(--out); } .hilo { stroke: var(--honey); stroke-width: 2; stroke-dasharray: 3 2; animation: cae .5s linear infinite; } @keyframes cae { to { stroke-dashoffset: -5; } }
  .tomo { transition: transform .4s var(--out); transition-delay: calc(var(--i) * 35ms); } @media (hover: hover) { .tomos:hover .tomo { transform: translateY(-9px); } }
</style>
