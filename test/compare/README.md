Comparison with the original
============================

`reference.mjs` runs on `raptor-journey-planner` 5.2.0 with Node, `port.lin` runs the same queries
on this port. Both print every journey, leg, stop time and transfer in one text form, and the two
files must be identical.

```sh
npm install raptor-journey-planner@5.2.0
TZ=UTC node test/compare/reference.mjs node_modules/raptor-journey-planner gtfs.zip 2027-01-06 > original.txt
LIN_LINKER=system lin run test/compare/port.lin gtfs.zip 2027-01-06 > port.txt
cmp original.txt port.txt
```

The queries are those of the original's `test/performance.ts` at 05:00, 10:00, 17:30 and 23:00,
again at 10:00 with the multiple criteria filter, and six range queries, each run sequentially and
in parallel. `queries.mjs` and `queries.lin` hold the same lists.

On the GB rail feed for 2027-01-06 the 126 queries that are not parallel give the same 801 journeys
line for line. The parallel range queries cannot be compared: with Lin 2.0.3 a frozen network
crashes the port when it is read, so `port.lin` stops at the first of them.
