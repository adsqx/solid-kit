import { Button } from "~/registry/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "~/registry/ui/dialog";
import { words } from "../page/data.js";
export default (props: { row: any }) => <Dialog><DialogTrigger as={Button<"button">} variant="outline">{props.row.text}</DialogTrigger><DialogContent><DialogHeader><DialogTitle>{props.row.about}</DialogTitle><DialogDescription>{props.row.note}</DialogDescription></DialogHeader>{words}</DialogContent></Dialog>;
