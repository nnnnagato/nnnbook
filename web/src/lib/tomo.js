// El alfabeto de nnnbook: letras de un solo trazo, con la «n» como forma madre.
// En SVG (y hacia abajo) sirven para el logo; en stage.js se levantan en tres dimensiones.
export const N = 'M0 120V0H46A44 44 0 0 1 90 44V120H62V46A18 18 0 0 0 44 28H28V120Z'
const ring = x => `M${x} 60a60 60 0 1 0 120 0a60 60 0 1 0 -120 0ZM${x + 28} 60a32 32 0 1 1 64 0a32 32 0 1 1 -64 0Z`
export const WORD = `M0 120H28V-64H0Z${ring(0)}${ring(132)}${ring(264)}M398 120H426V-64H398ZM426 72L464 0H498L462 58L500 120H465L426 72Z`
/** Avance de cada letra: tres «n» y luego «book». */
export const STEP = 106
