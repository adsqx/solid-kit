import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "~/registry/ui/card";
import { words } from "../page/data.js";
export default (props: { row: any }) => <Card><CardHeader><CardTitle>{props.row.name}</CardTitle><CardDescription>{props.row.note}</CardDescription></CardHeader><CardContent>{props.row.text} {words}</CardContent><CardFooter>{props.row.change}</CardFooter></Card>;
