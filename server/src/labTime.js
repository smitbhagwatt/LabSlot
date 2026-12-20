// India has a fixed UTC offset. Use UTC getters on the shifted clock so
// deploying on a machine in another time zone cannot change the lab date.
const IST_OFFSET_MS = 330 * 60_000;
const DAY_MS = 86_400_000;
export const HOURS = Array.from({ length: 8 }, (_, i) => 9 + i);

export function labClock(now) {
  const local = now.getTime() + IST_OFFSET_MS;
  const dates = Array.from({ length: 7 }, (_, i) =>
    new Date(local + i * DAY_MS).toISOString().slice(0, 10)
  );
  const hour = new Date(local).getUTCHours();
  return {
    dates,
    hasStarted: (day, start) => day < dates[0] || (day === dates[0] && start <= hour)
  };
}
