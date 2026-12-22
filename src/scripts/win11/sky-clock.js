/**
 * Sunrise, sunset and moon phase for the desktop clock widget.
 * Computed locally with the standard sunrise equation; no weather service.
 */

const RAD = Math.PI / 180;
const DAY = 86400000;
const J1970 = 2440587.5;
const J2000 = 2451545;

export const HOME = { lat: 37.7765, lon: 29.0864, zone: 'Europe/Istanbul' };

// Calendar day in the given zone, as a UTC timestamp close to local noon
function localNoon(date, zone) {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(date).split('-').map(Number);
  return Date.UTC(y, m - 1, d, 10);
}

export function sunTimes(date, { lat, lon, zone } = HOME) {
  const n = Math.round(localNoon(date, zone) / DAY + J1970 - J2000 - 0.0009 + lon / 360);
  const noon = n + 0.0009 - lon / 360;
  const M = (357.5291 + 0.98560028 * noon) * RAD;
  const C = 1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M);
  const lambda = M + (C + 180 + 102.9372) * RAD;
  const transit = J2000 + noon + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * lambda);
  const sinDec = Math.sin(lambda) * Math.sin(23.4397 * RAD);
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosH = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sinDec) / (Math.cos(lat * RAD) * cosDec);
  const half = Math.acos(Math.max(-1, Math.min(1, cosH))) / (2 * Math.PI);
  const toDate = j => new Date((j - J1970) * DAY);
  return { rise: toDate(transit - half), set: toDate(transit + half) };
}

/** 0 = new moon, 0.5 = full moon */
export function moonPhase(date) {
  const age = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / DAY / 29.530588853;
  return age - Math.floor(age);
}

/** Position of the body that is up now: 0 at its rise, 1 at its set */
export function skyState(date, place = HOME) {
  const { rise, set } = sunTimes(date, place);
  const now = date.getTime();
  if (now >= rise && now <= set) return { isDay: true, progress: (now - rise) / (set - rise), rise, set };
  const start = now > set ? set.getTime() : set.getTime() - DAY;
  const end = now > set ? rise.getTime() + DAY : rise.getTime();
  return { isDay: false, progress: (now - start) / (end - start), rise, set };
}
