const SPANISH_MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/**
 * Returns the Spanish label for the upcoming week starting on Monday,
 * e.g. "semana del 21 al 27 diciembre" or "semana del 28 diciembre al 3 enero".
 */
export function nextWeekLabel(reference: Date = new Date()): string {
  const monday = new Date(
    reference.getFullYear(),
    reference.getMonth(),
    reference.getDate(),
    0,
    0,
    0,
    0,
  );
  // JavaScript getDay(): 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const dayOfWeek = monday.getDay();
  const daysUntilNextMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
  monday.setDate(monday.getDate() + daysUntilNextMonday);

  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);

  const startDay = monday.getDate();
  const startMonth = SPANISH_MONTHS[monday.getMonth()];
  const endDay = sunday.getDate();
  const endMonth = SPANISH_MONTHS[sunday.getMonth()];

  if (startMonth === endMonth) {
    return `semana del ${startDay} al ${endDay} ${endMonth}`;
  }
  return `semana del ${startDay} ${startMonth} al ${endDay} ${endMonth}`;
}

export function formatUpdatedAt(timestamp: number): string {
  const date = new Date(timestamp);
  try {
    const day = date.getDate();
    const monthShort = date
      .toLocaleDateString('es', { month: 'short' })
      .replace('.', '');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day} ${monthShort}, ${hours}:${minutes}`;
  } catch {
    return date.toLocaleString('es');
  }
}
