export default {
  shows: row => row.on ? "vertical" : "horizontal",
  reads: node => node.getAttribute("data-orientation") ?? node.getAttribute("aria-orientation") ?? "horizontal",
};
