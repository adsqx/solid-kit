export const seed = Array.from({ length: 240 }, (_, i) => ({
  id: i + 1,
  name:
    ["Oslo", "Lisbon", "Kyoto", "Lima", "York", "Seoul"][i % 6] +
    " · " +
    String(i + 1).padStart(3, "0"),
  value: 1000 + ((i * 3791) % 4900),
  open: i % 4 !== 0,
}));
export function list(rows, query, mode, descending) {
  return rows
    .filter(
      (r) =>
        (mode !== "operations" || r.open) &&
        r.name.toLowerCase().includes(query.toLowerCase()),
    )
    .sort(descending ? (a, b) => b.value - a.value : (a, b) => a.id - b.id);
}
export function tick(rows, amount = 1) {
  return rows.map((r) => (r.id % 6 === 1 ? { ...r, value: r.value + amount } : r));
}
export const rankStep = index => index % 2 ? -173 : 173;
export function createTickStep() {
  const ranks = new URLSearchParams(location.search).get("replay") === "rank";
  let index = 0;
  return () => ranks ? rankStep(index++) : 1;
}
export const metric = (rows, mode) => [
  ["Records", rows.length],
  ["In progress", rows.filter((r) => r.open).length],
  [
    mode === "operations" ? "Backlog" : "Total units",
    mode === "operations"
      ? rows.filter((r) => !r.open).length
      : rows.reduce((s, r) => s + r.value, 0),
  ],
];
export function skin(name) {
  document.documentElement.dataset.skin = name;
  document.documentElement.dataset.theme = name === "studio" ? "light" : "dark";
  document.documentElement.classList.toggle("dark", name === "terminal");
}
export function groups(rows, mode) {
  if (mode === "operations")
    return [
      ["Queued", rows.filter((r) => !r.open).length],
      ["Assigned", rows.filter((r) => r.open && r.id % 3 === 0).length],
      ["Processing", rows.filter((r) => r.open && r.id % 3 !== 0).length],
    ];
  return ["Oslo", "Lisbon", "Kyoto", "Lima", "York", "Seoul"].map((city) => [
    city,
    rows.reduce((n, r) => n + (r.name.startsWith(city) ? r.value : 0), 0),
  ]);
}
