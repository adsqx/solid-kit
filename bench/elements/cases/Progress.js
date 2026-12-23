export default {
  shows: row => row.percent,
  // The shadcn recipe gives the value only to its bar, not to the reader: read it from the bar.
  reads: node => node.getAttribute("aria-valuenow") ?? Math.round(100 + parseFloat(node.firstElementChild.style.transform.slice("translateX(".length))),
};
