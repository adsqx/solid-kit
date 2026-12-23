import { Avatar, AvatarFallback } from "~/registry/ui/avatar";
export default (props: { row: any }) => <Avatar><AvatarFallback>{props.row.mark}</AvatarFallback></Avatar>;
