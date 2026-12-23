import { words } from "../page/data.js";
export default (props: { row: any }) => <section class="card"><header><div><h3>{props.row.name}</h3><p class="soft">{props.row.note}</p></div></header>{props.row.text} {words}<footer>{props.row.change}</footer></section>;
