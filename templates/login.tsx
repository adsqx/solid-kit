// The way in: one card, and next to it something to look at.
import { createSignal } from "solid-js";
import { Card, Checkbox, KitButton, KitLink, Separator, Stamp, Sticker, TextField } from "./kit";

export default function Login() {
  const [busy, setBusy] = createSignal(false);
  return <main class="t-login">
    <Card as="form" tone="raised" onSubmit={(event: SubmitEvent) => { event.preventDefault(); setBusy(true); setTimeout(() => setBusy(false), 1200); }}>
      <strong class="t-brand">Oak &amp; Quay</strong><h1 class="t-title">Welcome back</h1>
      <TextField label="E-mail" type="email" autocomplete="email" placeholder="you@company.com" required/><TextField label="Password" type="password" autocomplete="current-password" required/>
      <div class="t-split"><Checkbox>Keep me signed in</Checkbox><KitLink href="#">Forgot it?</KitLink></div>
      <KitButton look="solid" type="submit" busy={busy()}>Sign in</KitButton><Separator label="or"/><KitButton>Continue with a passkey</KitButton>
    </Card>
    <Card as="aside" tone="accent" class="t-poster"><Stamp text="SINCE 1924 · OAK & QUAY · " center="1924" motion="spin"/><p class="t-title">A calm place for loud money.</p><Sticker shape="burst" motion="float" movable turn={-9}>4.1%</Sticker></Card>
  </main>;
}
