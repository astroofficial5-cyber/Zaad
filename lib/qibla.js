// حساب اتجاه القبلة محليًا: الزاوية الأولية لدائرة العظمى (great-circle bearing) من المكان للكعبة.
// بيرجّع درجات من الشمال الحقيقي في المدى [0, 360).

export const KAABA = { lat: 21.4225, lon: 39.8262 };

const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

/** الاتجاه (بالدرجات من الشمال) من نقطة (lat, lon) للكعبة. */
export function qiblaDirection(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const φ1 = toRad(lat);
  const φ2 = toRad(KAABA.lat);
  const Δλ = toRad(KAABA.lon - lon);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;
  return bearing;
}
