# Quote text format

## Copy-ready text

Put the quote (or any text Chris will copy, like a message draft) alone in a
fenced block tagged `text`, as its own message. Anything for Chris goes in a
separate message before or after, never inside the block.

## Plain-text plant list

Chris's preferred plain-text list is one plant per line, `Qty x Size - Plant name`: use compact lowercase gallon sizes (`3g`), a literal `x`, and right-align quantities with leading spaces so the `x`, sizes and dashes line up; no prices or bullets. Put the list alone in a fenced `text` block.

```text
36 x 3g - Giant Leopard Plant
 3 x 7g - Sabal Minor Palm
```

## Standard quote (default)

```text
Delivery date to be confirmed

4 x 15 G Wax myrtle - $105.00 - $420.00
10 x 30 G Eagleston Holly - 45 G $595.00 - $395.00 - $3,950.00

Subtotal: $4,370.00
```

- First line: the job's `note_for_customer`, then a blank line. Skip both if
  the job note is empty.
- One line per item: `Qty x Size Plant - note - $Unit - $Line total`. Size,
  price and note are the line's selected candidate's (`job_lines`); a selected
  substitute prints its description as the plant. The note is the line's
  customer note (the candidate's override, else the supplier's reply;
  customer information only); leave the field out (with its dash) when empty. Never build a note from
  internal notes (they hold the customer's own requirements), AR notes or
  chat.
- Blank line, then `Subtotal: $X` as the last line.
- `G` for gallons; ` x ` between quantity and size; ` - ` between fields; `$`
  with two decimals and thousands commas. Keep non-gallon sizes as written
  (`24" box`).
- Line total = requested quantity × unit price, rounded to cents; subtotal =
  sum of line totals. Never use `available_quantity`.
- Plant names: common name only (the part before ` | `), unless Chris asks
  for botanical names.
- No heading, no pipes, no supplier names, no internal comments.

The examples are formats, not prices.

## Variants

| Chris wants | Command | Line shape |
|---|---|---|
| Standard quote | `quote-job <jobId>` | as above |
| Bid, per-unit prices, or quantities all 1 ("don't do the line total") | `quote-job <jobId> --no-totals` | `Qty x Size Plant - note - $Unit`, no subtotal |
| Availability list ("use ✅ for avail, red x for unavailable") | `quote-job <jobId> --status` | `Qty x Size Plant - ✅ - note - $Unit - $Line`; ❌ unavailable, `Partial qty`, `Can order`, `Diff Sz/Sub`, `Pending` |
| Only available and different-size lines | `quote-job <jobId> --status --only available,diff_size_sub` | same |
| Some lines only | `--items 748,754` | same |
| Grouped by project or phase (only when asked) | one `--items` run per group, group name above each | same; never merge groups |

For Partial Qty, show compact available/requested counts, e.g. `3/5` (`3 of 5` is also acceptable); if the available quantity is missing, say `Partial Qty — quantity unknown`, never invent it. Keep requested quantity for line math.

In the availability list the subtotal covers priced lines only. It uses the
job lines' current statuses; Chris's own
status edits in the app are the truth.

Any other format only when Chris asks for it; keep the rules above that he
didn't change.

## Unpriced lines

A standard quote refuses lines with no price (NULL) or quantity and names them; a $0 price quotes as $0.00. Fix
them, or quote the priced lines with `--items` and tell Chris (outside the
block) which lines are left out and why. Never drop a line silently or invent
a value to make it pass.

## Custom input

`render-quote --input /tmp/<thread>-quote.json [--no-totals] [--status]`
renders rows you supply (`job_id`, optional job `note_for_customer`, `items`
with `id`, `name`, `size`, `demanded_quantity`, `unit_price`,
`note_for_customer`, `status`). Use it only for rows that aren't saved yet in
that form; normally use `quote-job`.
