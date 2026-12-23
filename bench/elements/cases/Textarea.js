export default { count: 200, shows: row => row.name + row.text, reads: node => node.querySelector("label").textContent + node.querySelector("textarea").value };
