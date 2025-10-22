export const toDateKey = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseDateKey = (dateISO: string): Date => {
  const [year, month, day] = dateISO.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const isSameDay = (a: string, b: string): boolean => a === b;

export const daysBetween = (from: string, to: string): number => {
  const fromDate = parseDateKey(from);
  const toDate = parseDateKey(to);
  const diff = toDate.getTime() - fromDate.getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24));
};

export const getYesterdayKey = (): string => {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return toDateKey(date);
};

export const getLast7Dates = (endDateISO: string): string[] => {
  const end = parseDateKey(endDateISO);
  const dates: string[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    dates.push(toDateKey(d));
  }
  return dates;
};
