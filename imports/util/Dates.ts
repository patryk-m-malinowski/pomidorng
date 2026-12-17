export function addMonths(date: Date, months: number): Date {
  let newDate = new Date(date);
  newDate.setMonth(date.getMonth() + months);
  return newDate;
}

export function addDays(date: Date, days: number): Date {
  let newDate = new Date(date);
  newDate.setDate(date.getDate() + days);
  return newDate;
}

export function addHours(date: Date, hours: number): Date {
  let newDate = new Date(date);
  newDate.setHours(date.getHours() + hours);
  return newDate;
}

export function isToday(date: Date): boolean {
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

export function makeStartOfDay(date: Date): Date {
  let newDate = new Date(date);
  newDate.setHours(0, 0, 0, 0);
  return newDate;
}

export function makeEndOfDay(date: Date): Date {
  let newDate = new Date(date);
  newDate.setHours(23, 59, 59, 999);
  return newDate;
}
