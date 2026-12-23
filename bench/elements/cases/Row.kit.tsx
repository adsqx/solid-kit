import { Avatar, Row, Rows } from "@adsq/solid-kit";
export const Frame = (props: { children: any }) => <Rows label="Accounts">{props.children}</Rows>;
export default (props: { row: any }) => <Row lead={<Avatar name={props.row.mark}/>} title={props.row.name} note={props.row.note} value={props.row.value} detail={props.row.change} tone={props.row.tone}/>;
