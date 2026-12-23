import { Avatar, AvatarFallback } from "@/registry/new-york-v4/ui/avatar";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/registry/new-york-v4/ui/item";
export const Frame = ({ children }: { children: any }) => <ItemGroup>{children}</ItemGroup>;
export default ({ row }: { row: any }) => <Item><ItemMedia><Avatar><AvatarFallback>{row.mark}</AvatarFallback></Avatar></ItemMedia><ItemContent><ItemTitle>{row.name}</ItemTitle><ItemDescription>{row.note}</ItemDescription></ItemContent>
  <ItemContent><ItemTitle>{row.value}</ItemTitle><ItemDescription className={row.on ? "text-primary" : "text-destructive"}>{row.change}</ItemDescription></ItemContent></Item>;
