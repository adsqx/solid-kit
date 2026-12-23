import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/new-york-v4/ui/card";
import { words } from "../page/data.js";
export default ({ row }: { row: any }) => <Card><CardHeader><CardTitle>{row.name}</CardTitle><CardDescription>{row.note}</CardDescription></CardHeader><CardContent>{row.text} {words}</CardContent><CardFooter>{row.change}</CardFooter></Card>;
