<script module>
  const P = {
    today: 'M5 20V4h7a7 7 0 0 1 7 7v9h-4.500v-9a2.500 2.500 0 0 0-2.500-2.500H9.500V20z',
    diary: 'M4 6h16v14H4zM4 10.500h16M8 3.500V8M16 3.500V8M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01',
    ear: 'M4 15v-2a8 8 0 0 1 16 0v2M4 14h3.500v6H5.500A1.500 1.500 0 0 1 4 18.500zM20 14h-3.500v6h2a1.500 1.500 0 0 0 1.500-1.500z', share: 'M12 15V3.500M7.500 7.500L12 3.500l4.500 4M5 12v8h14v-8', dice: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01', stop: 'M7 7h10v10H7z', up: 'M12 19V6M6.500 11L12 5.500l5.500 5.500',
    library: 'M4 20V4h4v16zM8 20V7h4v13zM13.5 7.5l3.8-1 3.7 13-3.8 1zM2.5 20h19',
    friends: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20c0-4 2.6-6 6.5-6s6.5 2 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.4c2.2.8 3.5 2.7 3.5 5.6',
    settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
    bell: 'M6 10a6 6 0 1 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7M10 20.5h4',
    plus: 'M12 5v14M5 12h14', back: 'M14.5 5l-7 7 7 7', next: 'M9.5 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7',
    search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13M15.5 15.5L20 20', heart: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z',
    reply: 'M4 5h16v11H10l-5 4v-4H4z', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3.500 2', trash: 'M5 7h14M9.500 7V4h5v3M7 7l1 13h8l1-13',
    edit: 'M4 20l1-4L16 5l3 3L8 19zM13.500 7.500l3 3', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', type: 'M3 18L8 6l5 12M5 14h6M15 18v-5a3 3 0 0 1 6 0v5M15 15h6',
    pause: 'M8 5v14M16 5v14', play: 'M7 4.500v15l12-7.500z', file: 'M6 3h8l5 5v13H6zM14 3v5h5', word: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6', quote: 'M5 17c3-1 4-3 4-6H5V6h5v5M14 17c3-1 4-3 4-6h-4V6h5v5',
    image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  }
</script>
<script>let { name, size = 22, fill = false } = $props()</script>
<svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d={P[name]} /></svg>
<style>svg { flex: none; }</style>
