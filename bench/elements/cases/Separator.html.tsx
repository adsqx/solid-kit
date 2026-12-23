export default (props: { row: any }) => <div role="separator" aria-orientation={props.row.on ? "vertical" : undefined} class="line" classList={{ upright: props.row.on }}/>;
