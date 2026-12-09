// Búsqueda en la base de conocimiento (HU-09): sin acentos, sin mayúsculas y por relevancia.

const PALABRAS_VACIAS = new Set(
  "a al algo como con de del el en es esta este esto la las le lo los mas me mi mis muy no o para pero por que se sin su sus un una uno y ya hay tengo puedo cuando desde".split(" "),
);

export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Palabras útiles de la consulta: sin acentos, sin palabras vacías y de 3 letras o más. */
export function palabrasClave(consulta: string): string[] {
  const palabras = normalizar(consulta).split(/[^\p{L}\p{N}]+/u).filter((p) => p.length >= 3 && !PALABRAS_VACIAS.has(p));
  return [...new Set(palabras)];
}

export interface ArticuloBuscable {
  id: string;
  titulo: string;
  contenido: string;
}

/**
 * Ordena los artículos por relevancia: cada palabra pesa 3 si aparece en el título y 1 si aparece en el contenido.
 * Las palabras largas también coinciden por su raíz ("proyectores" encuentra "proyector").
 */
export function buscarArticulos<T extends ArticuloBuscable>(articulos: T[], consulta: string, limite = 20): T[] {
  const claves = palabrasClave(consulta).map((p) => (p.length >= 6 ? p.slice(0, -2) : p));
  if (claves.length === 0) return [];
  return articulos
    .map((a) => {
      const titulo = normalizar(a.titulo);
      const contenido = normalizar(a.contenido);
      const puntaje = claves.reduce((s, c) => s + (titulo.includes(c) ? 3 : 0) + (contenido.includes(c) ? 1 : 0), 0);
      return { a, puntaje };
    })
    .filter((r) => r.puntaje > 0)
    .sort((x, y) => y.puntaje - x.puntaje)
    .slice(0, limite)
    .map((r) => r.a);
}
