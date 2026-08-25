import {
  format,
  isToday as _isToday,
  isTomorrow as _isTomorrow,
  isThisWeek as _isThisWeek,
  isThisMonth as _isThisMonth,
  isThisYear as _isThisYear,
  isPast,
  parseISO,
  startOfDay,
} from "date-fns";

export const todayISO = () => format(new Date(), "yyyy-MM-dd");

export const toDate = (isoOrDate) => {
  if (!isoOrDate) return null;
  return typeof isoOrDate === "string" ? parseISO(isoOrDate) : isoOrDate;
};

export const isToday = (iso) => (iso ? _isToday(toDate(iso)) : false);
export const isTomorrow = (iso) => (iso ? _isTomorrow(toDate(iso)) : false);
export const isThisWeek = (iso) => (iso ? _isThisWeek(toDate(iso), { weekStartsOn: 1 }) : false);
export const isThisMonth = (iso) => (iso ? _isThisMonth(toDate(iso)) : false);
export const isThisYear = (iso) => (iso ? _isThisYear(toDate(iso)) : false);

export const isOverdue = (iso, status) => {
  if (!iso || status === "completed" || status === "cancelled") return false;
  return isPast(startOfDay(toDate(iso))) && !_isToday(toDate(iso));
};

export const formatDue = (iso) => {
  if (!iso) return null;
  if (isToday(iso)) return "Today";
  if (isTomorrow(iso)) return "Tomorrow";
  return format(toDate(iso), "d MMM");
};

export const formatDateLong = (iso) => format(toDate(iso) || new Date(), "EEEE, d MMMM");
