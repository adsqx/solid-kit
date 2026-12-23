import React, { memo, useState, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "./ui/button";
import { Card, CardTitle, CardHeader, CardContent } from "./ui/card";
import { Input } from "./ui/input";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "./ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { seed, list, tick, metric, groups, skin, createTickStep } from "../shared/data";
import "./theme.css";
import { runRankUpdate } from "../shared/rank-focus.js";
import "../shared/site.css";
const Row = memo(function Row({ row, select }) {
  return (
    <TableRow data-id={row.id}>
      <TableCell>{row.name}</TableCell>
      <TableCell>{row.value}</TableCell>
      <TableCell>
        <Button
          className="action"
          size="sm"
          variant="outline"
          aria-label={"Inspect " + row.name}
          onClick={(e) => select(row.id, e.currentTarget)}
        >
          Inspect
        </Button>
      </TableCell>
    </TableRow>
  );
});
function App() {
  const step = useMemo(createTickStep, []);
  const [rows, setRows] = useState(seed),
    [query, q] = useState(""),
    [mode, m] = useState("analytics"),
    [sort, s] = useState(false),
    [theme, t] = useState("studio"),
    [selected, select] = useState(null);
  const opener = useRef(null);
  const inspect = React.useCallback((id, el) => {
      opener.current = el;
      select(id);
    }, []),
    items = useMemo(
      () => list(rows, query, mode, sort),
      [rows, query, mode, sort],
    ),
    entry = rows.find((r) => r.id === selected);
  const group = useMemo(() => groups(rows, mode), [rows, mode]),
    scale = Math.max(...group.map((x) => +x[1]));
  return (
    <main>
      <div className="eyebrow">LEDGER / WORKSPACE</div>
      <h1>{mode === "analytics" ? "Activity ledger" : "Operations queue"}</h1>
      <p>Deterministic sample data · 240 accounts</p>
      <div className="skin-line" />
      <div className="tools">
        <Button
          className="action"
          onClick={() => m(mode === "analytics" ? "operations" : "analytics")}
        >
          Switch view
        </Button>
        <Button
          className="action"
          variant="outline"
          onClick={() => {
            const next = theme === "studio" ? "terminal" : "studio";
            skin(next);
            t(next);
          }}
        >
          Change skin
        </Button>
        <Button
          className="action"
          variant="outline"
          onClick={() => runRankUpdate(sort, () => { const amount = step(); setRows(rows => tick(rows, amount)); })}
        >
          Update values
        </Button>
      </div>
      <section className="metrics" aria-label="Summary">
        {metric(rows, mode).map(([label, value]) => (
          <Card className="panel" key={label}>
            <CardHeader>
              <CardTitle>{label}</CardTitle>
            </CardHeader>
            <CardContent className="metric">{value}</CardContent>
          </Card>
        ))}
      </section>
      <section className="panel distribution">
        <h2>{mode === "operations" ? "Queue stages" : "Units by region"}</h2>
        <ul className={mode === "operations" ? "stages" : "bars"}>
          {group.map(([name, value]) => (
            <li key={name}>
              <span>{name}</span>
              <meter aria-label={name} value={value} max={scale} />
              <b>{value}</b>
            </li>
          ))}
        </ul>
      </section>
      <div className="panel">
        <label htmlFor="filter">Filter accounts</label>
        <Input
          type="search"
          id="filter"
          value={query}
          onChange={(e) => q(e.target.value)}
          aria-invalid={query.length === 1 || undefined}
          aria-describedby={
            query.length === 1 ? "filter-hint filter-error" : "filter-hint"
          }
        />
        <small id="filter-hint">Try a city name.</small>
        {query.length === 1 && (
          <small id="filter-error">
            Enter at least two characters for a narrower match.
          </small>
        )}
      </div>
      <section className="panel table-panel">
        <div className="tools">
          <Button
            className="action"
            variant="outline"
            aria-pressed={sort}
            onClick={() => s(!sort)}
          >
            Sort by units
          </Button>
          <output>{items.length} accounts</output>
        </div>
        <Table className="data-table">
          <TableHeader>
            <TableRow>
              {["Account", "Units", "Details"].map((x) => (
                <TableHead key={x}>{x}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((row) => (
              <Row key={row.id} row={row} select={inspect} />
            ))}
          </TableBody>
        </Table>
      </section>
      <Dialog open={selected !== null} onOpenChange={(v) => !v && select(null)}>
        <DialogContent
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Account details</DialogTitle>
            <DialogDescription>
              {entry?.name} · {entry?.value} units
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </main>
  );
}
createRoot(document.getElementById("app")).render(<App />);
