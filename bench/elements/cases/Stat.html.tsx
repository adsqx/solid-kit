export default (props: { row: any }) => <div class="stat"><span>{props.row.name}</span><strong class={props.row.tone}>{props.row.value}</strong><small>{props.row.change}</small></div>;
