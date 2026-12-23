import { Button } from "@/registry/new-york-v4/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/registry/new-york-v4/ui/dialog";
import { words } from "../page/data.js";
export default ({ row }: { row: any }) => <Dialog><DialogTrigger asChild><Button variant="outline">{row.text}</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>{row.about}</DialogTitle><DialogDescription>{row.note}</DialogDescription></DialogHeader>{words}</DialogContent></Dialog>;
