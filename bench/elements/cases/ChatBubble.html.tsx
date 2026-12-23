import { words } from "../page/data.js";
export const Frame = (props: { children: any }) => <div class="scroll" role="log" aria-label="Talk" tabindex="0"><div class="talk">{props.children}</div></div>;
export default (props: { row: any }) => <article class={props.row.id % 2 ? "me" : "them"}><div><div class="soft">{props.row.name}<small>{props.row.note}</small></div><p>{props.row.text}. {words}</p></div></article>;
