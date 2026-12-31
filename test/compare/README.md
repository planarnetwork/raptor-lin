Comparison with the original
============================

`reference.mjs` runs on `raptor-journey-planner` with Node, `port.lin` runs the same queries on this
port. Both print every journey, leg, stop time and transfer in one text form, and the two files must
be identical, except that the original counts the stop times of a leg found on a later day from the
day the journey departed, so they are a day or two ahead of the port's.

The original has to plan a group of stations as one place. 5.2.0 does not, so use a build of its
repository that does.

```sh
TZ=UTC node test/compare/reference.mjs ../raptor gtfs.zip 2027-01-06 > original.txt
LIN_LINKER=system lin run test/compare/port.lin gtfs.zip 2027-01-06 > port.txt
cmp original.txt port.txt
```

The queries are those of the original's `test/performance.ts` at 05:00, 10:00, 17:30 and 23:00,
again at 10:00 with the multiple criteria filter, and six range queries, each run sequentially and
in parallel. `queries.mjs` and `queries.lin` hold the same lists.

On the GB rail feed for 2027-01-12 all 132 queries give the same journeys, line for line apart
from those later days.

Before a release
----------------

`query-times.lin` runs the group and range queries with the multiple criteria filter and writes
only their time. Run it on the last release and on the change, and compare both the times and the
instructions. Anything over 2% up needs a reason.

```sh
lin build test/compare/query-times.lin -o query-times
./query-times gtfs.zip 2027-01-06
LIN_NO_AVX512=1 lin build test/compare/query-times.lin -o query-counts
valgrind --tool=callgrind ./query-counts gtfs.zip 2027-01-06
```
