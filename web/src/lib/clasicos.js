// Clásicos para la portada y la entrada: [título, autoría, páginas, cómo empieza]
export const CLASICOS = [
  ['Don Quijote', 'Miguel de Cervantes', 863, 'En un lugar de la Mancha, de cuyo nombre no quiero acordarme…'], ['Peter Pan', 'J. M. Barrie', 190, 'Todos los niños crecen, excepto uno.'],
  ['Moby Dick', 'Herman Melville', 720, 'Llamadme Ismael.'], ['Platero y yo', 'Juan Ramón Jiménez', 210, 'Platero es pequeño, peludo, suave; tan blando por fuera, que se diría todo de algodón…'],
  ['Ana Karenina', 'León Tolstói', 890, 'Todas las familias felices se parecen; las desdichadas lo son cada una a su modo.'], ['La metamorfosis', 'Franz Kafka', 130, 'Una mañana, tras un sueño intranquilo, Gregorio Samsa se despertó convertido en un monstruoso insecto.'],
  ['Orgullo y prejuicio', 'Jane Austen', 430, 'Es una verdad mundialmente reconocida que un hombre soltero, poseedor de una gran fortuna, necesita una esposa.'], ['Historia de dos ciudades', 'Charles Dickens', 480, 'Era el mejor de los tiempos, era el peor de los tiempos…'],
  ['El Lazarillo', 'Anónimo', 150, 'Pues sepa vuestra merced, ante todas cosas, que a mí llaman Lázaro de Tormes…'],
].map(([title, author, pages, line]) => ({ title, author, pages, line }))
const T = 'Niebla,Emma,Drácula,Marianela,Frankenstein,Doña Bárbara,Persuasión,Azul,María,La Regenta,Martín Rivas,Ivanhoe,Walden,Tristana,La vorágine,Mujercitas,Cándido,Germinal,Jane Eyre,Oliver Twist,La Celestina,Fortunata y Jacinta,El matadero,Cumbres Borrascosas,La isla del tesoro,Hamlet,Aura,El jugador,Nana,Middlemarch'.split(',')
export const LOMOS = T.map((title, i) => ({ title, pages: 140 + i * 173 % 620 }))
