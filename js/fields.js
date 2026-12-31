// Definición de campos del catálogo

// Columnas que la app llena sola (van primero en la hoja de cálculo).
// fotos_extra: IDs de Drive de las demás fotos de la ficha, separados por coma
// (la foto de id_imagen es la portada).
export const SYSTEM_COLS = ['id_imagen', 'archivo', 'enlace', 'actualizado', 'fotos_extra'];

// Campos base: siempre existen y no se pueden borrar. Este es el orden del formulario.
// (La clave del título sigue siendo 'leyenda' para no perder lo ya capturado en la hoja.)
// size: 'wide' ocupa todo el ancho; 'third', un tercio (en computadora).
export const BASE_FIELDS = [
  { key: 'leyenda', label: 'Título', type: 'text', base: true, size: 'wide' },
  { key: 'precio', label: 'Precio', type: 'money', base: true, size: 'third' },
  { key: 'acunacion', label: 'Acuñación', type: 'number', base: true, size: 'third' },
  { key: 'anio', label: 'Año', type: 'number', base: true, size: 'third' },
  { key: 'descripcion', label: 'Descripción', type: 'textarea', base: true, size: 'wide' },
  { key: 'categoria', label: 'Categoría', type: 'category', base: true, size: 'wide' },
  { key: 'etiquetas', label: 'Etiquetas', type: 'tags', base: true, size: 'wide' },
];

// Tipos disponibles para campos personalizados
export const FIELD_TYPES = {
  text: 'Texto corto',
  textarea: 'Texto largo',
  number: 'Número',
  date: 'Fecha',
  select: 'Lista de opciones',
  checkbox: 'Sí / No',
};

export const RESERVED_KEYS = new Set([...SYSTEM_COLS, ...BASE_FIELDS.map((f) => f.key)]);
