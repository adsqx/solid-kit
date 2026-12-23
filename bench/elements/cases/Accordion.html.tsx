import { words } from "../page/data.js";
export default (props: { row: any }) => <div class="folds">
  <details name={"fold" + props.row.id} open><summary><span>{props.row.text}</span></summary><div>{words}</div></details>
  <details name={"fold" + props.row.id}><summary><span>Second</span></summary><div>{words}</div></details>
  <details name={"fold" + props.row.id}><summary><span>Third</span></summary><div>{words}</div></details></div>;
