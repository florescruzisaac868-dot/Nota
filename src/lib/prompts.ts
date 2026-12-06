export const DRAW_PROMPTS: { title: string; detail: string; minutes: number }[] = [
  { title: "Gesto de mano", detail: "Treinta segundos. Solo el contorno y la dirección del pulgar.", minutes: 1 },
  { title: "Taza y sombra", detail: "Una taza real. Marca la elipse de la boca y una sola sombra.", minutes: 10 },
  { title: "Perspectiva de pasillo", detail: "Un punto de fuga. Suelo, techo y una puerta.", minutes: 15 },
  { title: "Tres valores", detail: "Solo blanco, gris medio y negro. Un objeto de la mesa.", minutes: 20 },
  { title: "Retrato de memoria", detail: "Alguien que viste hoy. Proporción antes que detalle.", minutes: 12 },
  { title: "Planta en negativo", detail: "Dibuja el aire alrededor de las hojas, no las hojas.", minutes: 10 },
  { title: "Caja en escorzo", detail: "Una caja abierta. Las aristas traseras más cortas.", minutes: 8 },
  { title: "Arruga de tela", detail: "Una manga o una sábana. Sigue un pliegue de punta a punta.", minutes: 15 },
  { title: "Ojo, solo el ojo", detail: "Párpado, iris y un reflejo. Nada de pestañas decorativas.", minutes: 10 },
  { title: "Silueta de 60 segundos", detail: "Una persona caminando. Una línea continua.", minutes: 1 },
  { title: "Naturaleza muerta de tres", detail: "Alto, mediano, bajo. Que se toquen.", minutes: 25 },
  { title: "Manos entrelazadas", detail: "Bloquea las masas antes de separar dedos.", minutes: 12 },
  { title: "Ventana y reflejo", detail: "Lo de dentro y lo de fuera en el mismo cristal.", minutes: 15 },
  { title: "Zapato", detail: "La suela en perspectiva y el nudo, sin simetría falsa.", minutes: 10 },
  { title: "Nube concreta", detail: "Una nube de hoy. Bordes duros y blandos a la vez.", minutes: 5 },
  { title: "Silla vacía", detail: "Patas, asiento y el hueco. Mide con el lápiz.", minutes: 12 },
  { title: "Perfil a ciegas", detail: "Mira el modelo, no el papel, durante un minuto.", minutes: 2 },
  { title: "Escalera", detail: "Tres escalones. La huella y la contrahuella iguales.", minutes: 8 },
  { title: "Bodegón de cubo", detail: "Tu cubo de speedcubing, tres cuartos, stickers simples.", minutes: 10 },
  { title: "Luz de lámpara", detail: "Un cono de luz y lo que queda fuera.", minutes: 15 },
  { title: "Calle desde arriba", detail: "Como si miraras desde un segundo piso.", minutes: 20 },
  { title: "Oreja", detail: "La forma de signo de interrogación, luego el interior.", minutes: 8 },
  { title: "Botella transparente", detail: "Dos elipses y las distorsiones del fondo.", minutes: 12 },
  { title: "Gesto de espalda", detail: "Omóplatos y la línea de la columna. Un minuto.", minutes: 1 },
  { title: "Mapa de mi cuarto", detail: "Planta, no vista. Puerta, cama, mesa.", minutes: 10 },
  { title: "Fruta cortada", detail: "Mitad de limón o manzana. Semillas incluidas.", minutes: 12 },
  { title: "Tipografía a mano", detail: "Escribe NŌTA cinco veces, cada vez más geométrica.", minutes: 5 },
  { title: "Reflejo en cuchara", detail: "Lo que se curva. No corrijas hacia lo real.", minutes: 8 },
  { title: "Árbol sin hojas", detail: "El tronco grueso, ramas que adelgazan.", minutes: 15 },
  { title: "Autorretrato con una luz", detail: "Solo el lado iluminado. El resto, contorno.", minutes: 20 },
  { title: "Pájaro de memoria", detail: "Pico, masa del cuerpo, una pata. Rápido.", minutes: 3 },
  { title: "Esquina de edificio", detail: "Dos fachadas y el cielo como forma.", minutes: 15 },
  { title: "Cubiertos", detail: "Tenedor, cuchillo, cuchara alineados. Elipses del mango.", minutes: 10 },
  { title: "Lluvia en la ventana", detail: "Cinco gotas grandes y la ciudad borrosa detrás.", minutes: 8 },
  { title: "Pie descalzo", detail: "Tobillo, empeine y los cinco dedos sin miedo.", minutes: 12 },
  { title: "Estudio de valor largo", detail: "Veinticinco minutos. Un solo objeto. Nada de línea al final.", minutes: 25 },
];

export function promptForDate(d: Date): (typeof DRAW_PROMPTS)[number] {
  const start = new Date(d.getFullYear(), 0, 0);
  const diff = Math.round((d.getTime() - start.getTime()) / 86_400_000);
  return DRAW_PROMPTS[((diff % DRAW_PROMPTS.length) + DRAW_PROMPTS.length) % DRAW_PROMPTS.length];
}
