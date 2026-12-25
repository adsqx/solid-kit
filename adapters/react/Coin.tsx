/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { memo, useState, type JSX } from "react";
import { part, type Part } from "./presentation";
import { drawn } from "../../src/coins";
import { initials } from "../../src/initials";
import "../../src/coin.css";

const glyphs: Record<string, () => JSX.Element> = {
  BTC: () => <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#ee901d"/><path transform="rotate(13 12 12)" fill="#fff" fillRule="evenodd" d="M7 6h2V4h1.7v2h1.5V4H14v2.1c4.4.7 4.2 4.4 2.2 5.3 2.9.9 2.5 5.9-2.2 6.4V20h-1.8v-2h-1.5v2H9v-2H6.5l.5-2h1.4V8H7zm4 2v3c4.7.3 4.9-3.3 0-3zm0 4.7v3.2c5.8.4 5.9-3.6 0-3.2Z"/></svg>,
  ETH: () => <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#6078d7"/><path fill="#fff" d="M12 3 6.6 12 12 15.1l5.4-3.1zM6.6 13l5.4 7.7 5.4-7.7-5.4 3.2z"/><path fill="#2f4494" opacity=".42" d="M12 3v12.1l5.4-3.1zM12 16.2v4.5l5.4-7.7z"/></svg>,
  SOL: () => <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#15151c"/><path fill="#38dfb3" d="M7.5 6.5h11L16 9H5z"/><path fill="#7fa7ec" d="M5 10.7h11l2.5 2.5h-11z"/><path fill="#bc7cf5" d="M7.5 15h11L16 17.5H5z"/></svg>,
};
const assetOf = (symbol: string) => /^(.+)(USDT|USDC)$/.exec(symbol)?.[1] ?? symbol;
/** 1000PEPE is PEPE sold by the thousand: the number is not its name. */
const nameOf = (symbol: string) => assetOf(symbol).replace(/^10{2,}(?=\p{L})/u, "");
const letters = (coin: string) => Array.from(coin).slice(0, 2).join("");
type Mark = Omit<Part<HTMLSpanElement>, "children">;
export function Avatar({ name, src, ...rest }: Mark & { name: string; src?: string | undefined }) {
  const [failed, fail] = useState<string>();
  return <span aria-hidden="true" {...part("kit-avatar", rest)}>{src && failed !== src
    ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => fail(src)}/> : initials(name)}</span>;
}
export const Coin = /* @__PURE__ */ memo(function Coin({ symbol, path = "/coins/", ...rest }: Mark & { symbol: string; path?: string | undefined }) {
  const coin = nameOf(symbol), mark = Object.hasOwn(glyphs, coin) && glyphs[coin], picture = !mark && drawn.has(coin);
  return <span aria-hidden="true" {...part("kit-coin", rest)} data-picture={picture || undefined}>
    {mark ? mark() : picture ? <img src={path + coin + ".svg"} alt="" loading="lazy" decoding="async"/> : letters(coin)}
  </span>;
});
