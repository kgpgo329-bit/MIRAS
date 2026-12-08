const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

const ARABIC_WEEKDAYS = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]);
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatArabicFullDate(dateOrKey: Date | string): string {
  const d = typeof dateOrKey === "string" ? parseDateKey(dateOrKey) : dateOrKey;
  const weekday = ARABIC_WEEKDAYS[d.getDay()];
  const day = toArabicDigits(d.getDate());
  const month = ARABIC_MONTHS[d.getMonth()];
  const year = toArabicDigits(d.getFullYear());
  return `${weekday}، ${day} ${month} ${year}`;
}

export function formatArabicShortDate(dateOrKey: Date | string): string {
  const d = typeof dateOrKey === "string" ? parseDateKey(dateOrKey) : dateOrKey;
  const day = toArabicDigits(d.getDate());
  const month = ARABIC_MONTHS[d.getMonth()];
  const year = toArabicDigits(d.getFullYear());
  return `${day} ${month} ${year}`;
}

export function formatArabicMonthYear(year: number, monthIndex: number): string {
  return `${ARABIC_MONTHS[monthIndex]} ${toArabicDigits(year)}`;
}

export function formatArabicTime(isoString: string | null): string {
  if (!isoString) return "--:--";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "--:--";
  const hours24 = d.getHours();
  const period = hours24 >= 12 ? "م" : "ص";
  const hours12 = hours24 % 12 || 12;
  const mins = String(d.getMinutes()).padStart(2, "0");
  return `${toArabicDigits(String(hours12).padStart(2, "0"))}:${toArabicDigits(mins)} ${period}`;
}

export function formatDurationHHMM(totalMinutes: number): string {
  const safe = Math.max(0, Math.floor(totalMinutes));
  const h = String(Math.floor(safe / 60)).padStart(2, "0");
  const m = String(safe % 60).padStart(2, "0");
  return `${toArabicDigits(h)}:${toArabicDigits(m)}`;
}

export function minutesToHoursDecimal(totalMinutes: number): number {
  return Math.round((Math.max(0, totalMinutes) / 60) * 10) / 10;
}
