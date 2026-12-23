import { Button } from "@/registry/new-york-v4/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/registry/new-york-v4/ui/tooltip";
export const Frame = ({ children }: { children: any }) => <TooltipProvider><div>{children}</div></TooltipProvider>;
export default ({ row }: { row: any }) => <Tooltip><TooltipTrigger asChild><Button variant="outline">{row.text}</Button></TooltipTrigger><TooltipContent>{row.about}</TooltipContent></Tooltip>;
