export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function addDaysIso(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function diffNightsIso(checkInIso: string, checkOutIso: string): number {
  const start = parseIsoDate(checkInIso);
  const end = parseIsoDate(checkOutIso);
  const ms = end.getTime() - start.getTime();
  return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)));
}

export function formatReadableIso(iso: string): string {
  const date = parseIsoDate(iso);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortIso(iso: string): string {
  const date = parseIsoDate(iso);
  return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
}

export function getMonthGrid(year: number, monthIndex: number): {
  title: string;
  leadingBlanks: number;
  days: Array<{ day: number; iso: string }>;
} {
  const first = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const title = first.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const days: Array<{ day: number; iso: string }> = [];
  for (let d = 1; d <= daysInMonth; d++) {
    days.push({
      day: d,
      iso: toIsoDate(new Date(year, monthIndex, d)),
    });
  }
  return {
    title,
    leadingBlanks: first.getDay(),
    days,
  };
}

export function getDefaultStayDates(): {
  todayIso: string;
  checkInIso: string;
  checkOutIso: string;
} {
  const now = new Date();
  const todayIso = toIsoDate(now);
  return {
    todayIso,
    checkInIso: addDaysIso(todayIso, 3),
    checkOutIso: addDaysIso(todayIso, 5),
  };
}

export function isIsoDateInRanges(
  iso: string,
  ranges: Array<{ checkInIso: string; checkOutIso: string }>
): boolean {
  for (const r of ranges) {
    if (iso >= r.checkInIso && iso < r.checkOutIso) {
      return true;
    }
  }
  return false;
}

export function doesRangeOverlapBlocked(
  checkInIso: string,
  checkOutIso: string,
  ranges: Array<{ checkInIso: string; checkOutIso: string }>
): boolean {
  for (const r of ranges) {
    if (checkInIso < r.checkOutIso && checkOutIso > r.checkInIso) {
      return true;
    }
  }
  return false;
}
