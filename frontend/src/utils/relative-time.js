const formatter = new Intl.RelativeTimeFormat("vi", { numeric: "auto" });
const UNITS = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

export const toRelativeTime = (isoDate) => {
  const seconds = Math.min(0, (new Date(isoDate) - Date.now()) / 1000);
  const [unit, size] = UNITS.find(([, value]) => -seconds >= value) ?? [];
  return unit ? formatter.format(Math.trunc(seconds / size), unit) : "Vừa xong";
};
