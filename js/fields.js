// Definición de campos del catálogo

// Columnas que la app llena sola (van primero en la hoja de cálculo)
export const SYSTEM_COLS = ['id_imagen', 'archivo', 'enlace', 'actualizado'];

// Campos base: siempre existen y no se pueden borrar
export const BASE_FIELDS = [
  { key: 'leyenda', label: 'Leyenda / título', type: 'text', base: true },
  { key: 'descripcion', label: 'Descripción', type: 'textarea', base: true },
  { key: 'categoria', label: 'Categoría', type: 'category', base: true },
  { key: 'etiquetas', label: 'Etiquetas', type: 'tags', base: true },
  { key: 'anio', label: 'Año', type: 'number', base: true },
  { key: 'precio', label: 'Precio', type: 'money', base: true },
  { key: 'codigo', label: 'Código / SKU', type: 'text', base: true },
  { key: 'autor', label: 'Autor', type: 'text', base: true },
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
