// The records. Every arm shows the same ones; a changed record differs in every field that can change.
const cities = ["Oslo", "Lisbon", "Kyoto", "Lima", "York", "Seoul"], marks = ["OS", "LI", "KY", "MA", "YO", "SE"];
export const options = ["Daily", "Weekly", "Monthly", "Quarterly", "Yearly", "Hourly", "Never", "Custom"].map(label => ({ value: label.toLowerCase(), label }));
export const few = options.slice(0, 3);
export const actions = ["Open", "Rename", "Duplicate", "Share", "Archive"].map(label => ({ id: label.toLowerCase(), label }));
export const words = "Updated from the last import. Values are checked twice a day.";
export const labelOf = value => options.find(option => option.value === value).label;
export const nothing = () => {};

/** What a record keeps. */
export const fixed = id => ({ id, name: cities[id % 6] + " " + String(id + 1).padStart(4, "0"), note: "Region " + (id % 9 + 1), about: "About " + cities[id % 6] + " " + (id + 1) });
/** What changes. `turn` 0 is the first state, each next turn is a change. */
export function moving(id, turn = 0) {
  const value = 1000 + (id * 3791) % 4900 + turn, on = (id + turn) % 2 === 0;
  return {
    text: cities[id % 6] + " " + value, value, on, tone: on ? "up" : "down", change: (on ? "+" : "-") + (value % 97) / 10 + "%",
    mark: marks[(id + turn) % 6], percent: (id * 37 + turn * 11) % 101, pick: few[(id + turn) % 3].value,
  };
}
export const record = (id, turn = 0) => ({ ...fixed(id), ...moving(id, turn) });
