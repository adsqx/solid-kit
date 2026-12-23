// How to read a control's state from the page, whatever it is made of.
export const checked = node => { const input = node.querySelector("input"); return (input ? input.checked : node.querySelector("[aria-checked]").getAttribute("aria-checked") === "true") ? " on" : " off"; };
export const typed = node => node.textContent + node.querySelector("input,textarea").value;
export const all = (node, selector) => [...node.querySelectorAll(selector)].map(item => item.textContent).join(" ");
