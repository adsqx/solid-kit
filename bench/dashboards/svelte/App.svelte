<script>
  import { tick } from "svelte";
  import { seed, list, metric, groups, skin, createTickStep } from "../shared/data.js";
  import { runRankUpdate } from "../shared/rank-focus.js";
  let rows = $state(seed.map(row => ({...row})));
  let query = $state(""), mode = $state("analytics");
  let descending = $state(false), theme = $state("studio");
  let selected = $state(null);
  let dialog = $state(), heading = $state(), opener;
  let items = $derived(list(rows, query, mode, descending));
  let summary = $derived(metric(rows, mode));
  let group = $derived(groups(rows, mode));
  let scale = $derived(Math.max(...group.map(x => +x[1])));
  let entry = $derived(selected === null ? undefined : rows[selected - 1]);
  const changedIndices = seed.flatMap((r,i) => r.id % 6 === 1 ? [i] : []);
  const step = createTickStep();
  function update() {
    runRankUpdate(descending, () => {
      const amount = step();
      for (const index of changedIndices) rows[index].value += amount;
    });
  }
  async function inspect(id, e) {
    opener = e.currentTarget;
    selected = id;
    await tick();
    dialog.showModal();
    heading.focus({preventScroll:true});
  }
  function close() {
    dialog.close();
    selected = null;
    opener?.focus({preventScroll:true});
  }
</script>

<main>
  <div class="eyebrow">LEDGER / WORKSPACE</div>
  <h1>{mode === "analytics" ? "Activity ledger" : "Operations queue"}</h1>
  <p>Deterministic sample data · 240 accounts</p>
  <div class="skin-line"></div>
  <div class="tools">
    <button class="action" onclick={() => mode = mode === "analytics" ? "operations" : "analytics"}>Switch view</button>
    <button class="action" onclick={() => {theme = theme === "studio" ? "terminal" : "studio"; skin(theme);}}>Change skin</button>
    <button class="action" onclick={update}>Update values</button>
  </div>
  <section class="metrics" aria-label="Summary">
    {#each summary as [label, value] (label)}
      <section class="panel">
        <header><h3>{label}</h3></header>
        <b class="metric">{value}</b>
      </section>
    {/each}
  </section>
  <section class="panel distribution">
    <h2>{mode === "operations" ? "Queue stages" : "Units by region"}</h2>
    <ul class={mode === "operations" ? "stages" : "bars"}>
      {#each group as [name, value] (name)}
        <li><span>{name}</span><meter aria-label={name} {value} max={scale}></meter><b>{value}</b></li>
      {/each}
    </ul>
  </section>
  <div class="panel field">
    <label for="filter">Filter accounts</label>
    <input id="filter" type="search" bind:value={query}
      aria-invalid={query.length === 1 || undefined}
      aria-describedby={query.length === 1 ? "filter-hint filter-error" : "filter-hint"} />
    <small id="filter-hint">Try a city name.</small>
    {#if query.length === 1}
      <small id="filter-error">Enter at least two characters for a narrower match.</small>
    {/if}
  </div>
  <section class="panel table-panel">
    <div class="tools">
      <button class="action" aria-pressed={descending} onclick={() => descending = !descending}>Sort by units</button>
      <output>{items.length} accounts</output>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th scope="col">Account</th><th scope="col">Units</th><th scope="col">Details</th></tr></thead>
        <tbody>
          {#each items as r (r.id)}
            <tr data-id={r.id}>
              <td>{r.name}</td>
              <td>{r.value}</td>
              <td><button class="action" aria-label={"Inspect " + r.name} onclick={e => inspect(r.id, e)}>Inspect</button></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
  {#if entry}
    <dialog bind:this={dialog} aria-labelledby="account-details" oncancel={e => {e.preventDefault(); close();}}>
      <h2 id="account-details" tabindex="-1" bind:this={heading}>Account details</h2>
      <p>{entry.name} · {entry.value} units</p>
      <button class="action" onclick={close}>Close</button>
    </dialog>
  {/if}
</main>
