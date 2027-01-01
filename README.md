Raptor Journey Planner for Lin
==============================

A port of [raptor](https://github.com/planarnetwork/raptor) 5.2.0 to
[Lin](https://github.com/Lin-Language/Lin): a near direct implementation of the
[Round bAsed Public Transit Optimized Router (Raptor)](https://www.microsoft.com/en-us/research/wp-content/uploads/2012/01/raptor_alenex.pdf)
journey planning algorithm as described in the paper.

It contains the range query (rRaptor) algorithm and runs across multiple threads: a range query can
spread its scans over a pool of threads, and separate depart after queries can be answered
concurrently. It does not contain the multi-criteria (mcRaptor) variant, although results can be
filtered on multiple criteria after they are found.

Additional features not in the paper implementation:
 - Calendars are checked to ensure services are running on the specified day
 - Multi-day journeys
 - The origin and destination may be a set of stops, searched as one query for the best journeys between them
 - Interchange time at each station is applied
 - Pickup / set down marker of stop times are obeyed
 - Multi-criteria journey filtering
 - Taking a footpath counts towards the number of changes (journey legs)
 - Journeys are planned between stations, and platforms are retained for display

## Installation

Needs Lin 2.1.0 or later.

It works with any well-formed GTFS data set. A package is a folder of Lin files under
`lin_modules/`. Add the dependency to your `lin-package.json`:

```json
{
  "dependencies": {
    "raptor-lin": { "repo": "planarnetwork/raptor-lin", "version": "0.7.0", "sha256": "<of the release asset>" }
  }
}
```

then run `scripts/packages.sh install` (copy the script from this repository). The GTFS loader,
[gtfs-lin](https://github.com/planarnetwork/gtfs-lin), is the only dependency and is installed with
it.

Import from `lin_modules/raptor-lin/src/index`, or from the module that declares a function: a call
through the index is an indirect call.

## Queries

Every query is built the same way: load a feed, create a network from it, then plan. Loading and
planning can fail, so they return an `Error` to be handled with `is Error`.

### Depart After Query

Find the first results that depart after a specific time

```lin
import {
  createDepartAfterQuery,
  createNetwork,
  getResults,
  loadGTFS,
  plan
} from "../lin_modules/raptor-lin/src/index"
import { today } from "std/datetime"
import { print } from "std/io"

val feed = loadGTFS("gtfs.zip")

match feed
  is Error => print(feed["message"])
  else =>
    val network = createNetwork(feed)

    match network
      is Error => print(network["message"])
      else =>
        val query = createDepartAfterQuery(network, getResults)

        match query.plan("NRW", "STA", today(), 9 * 60 * 60)
          is Error => print("cannot plan for today")
          else => print("planned")
```

### Group Station Depart After Query

Find the best journeys from any of several origins to any of several destinations

```lin
val query = createGroupStationDepartAfterQuery(network, getResults)
val journeys = query.plan(["NRW"], ["LST", "EUS"], today(), 9 * 60 * 60)
```

It finds the best journeys from any station of the first list to any station of the second. A journey
is returned if no other, between any of the stations, arrives as soon in as few legs, and its legs
say which stations it uses. A walk is a leg. So there is not a journey for every destination: to
have the best journeys to each, plan once per destination and join the results.

- A journey does not walk from one origin to start at another, or finish by walking from one
  destination to another. It may walk to or from a station in neither list.
- A train that calls at several origins is boarded at the last of them, and a journey ends at the
  first destination it reaches.
- Of journeys arriving together on as many trains, the one departing later is kept where the scan
  found both, then the one walking least. The order of the lists makes no difference.
- A station in both lists is not a destination. With no origins or destinations left there are no
  journeys.

A journey that ends on foot is compared with the interchange time of the station it walks from
added to it, so a train arriving later can be preferred to it: usually by a few minutes, by 20 or so where
several footpaths follow each other.

### Range Query

Find results departing between a time range

```lin
val query = createRangeQuery(network, getResults)
val journeys = query.plan("NRW", "LST", today(), 9 * 60 * 60, 11 * 60 * 60)
```

A journey walked all the way can set off at any time, so a range query does not list it, and between
stations joined by footpaths it lists the trains that no walk beats on both arrival and number of
legs. A depart after query returns the walk, leaving at the time asked.

### Searching a whole day

`scanDay` searches every departure of a date from one stop, latest first, keeping the labels of one
search for the next (range Raptor). A journey is only reached if it beats every journey that sets
off later: one that leaves no earlier, arrives no later and takes no more legs hides it, and of
equal journeys only one is found. After each search the callback is given the labels, where
`reached` names the stops that search got to sooner.

```lin
val raptor = createRangeRaptorAlgorithm(network["timetable"])

raptor.scanDay(origin, date, labels => print("${labels["reached"].length()} rounds"))
```

It is not the range query above, which searches from each departure time afresh and builds
journeys.

### Parallel Range Query

Runs the scans of a range query on a pool of threads instead of one after another, and stops once it
has enough journeys.

```lin
val query = createParallelRangeQuery(network, 8, [createMultipleCriteriaFilter()])

match query
  is Error => print(query["message"])
  else =>
    val journeys = query.plan("NRW", "LST", today(), 1, 24 * 60 * 60, 20)
```

The scans are dispatched in batches the size of the pool, so asking for 20 journeys may return a
few more: the batch that reaches the target is finished rather than abandoned.

### Parallel Depart After Query

Hands each query to a thread of a pool and returns a promise of its journeys. This answers more
queries at once, it does not make a single query faster.

```lin
val query = createParallelDepartAfterQuery(network, getResults, 8)

match query
  is Error => print(query["message"])
  else =>
    val journeys = await(query.plan("NRW", "LST", today(), 9 * 60 * 60))
```

Creating either parallel query freezes the network, which its threads then share rather than copy.
A frozen network must not be changed.

### Filters

By default the multi-criteria filter keeps journeys as long as there are no subsequent journeys that
arrive sooner and have the same or less changes.

```lin
val maxSearchDays = 3
val query = createRangeQuery(network, getResults, maxSearchDays, [createMultipleCriteriaFilter()])
```

## Loading a feed

`loadGTFS` takes the path of a zip, its bytes, or a stream of them. See
[gtfs-lin](https://github.com/planarnetwork/gtfs-lin) for its options.

## Stops and stations

Journeys are planned between stations, because that is where interchange time and transfers are
defined and the only place a change of vehicle is possible. `loadGTFS` returns the feed exactly as
it finds it; stops are resolved to their station when the timetable is built, following
`parent_station` up through however many levels of grouping the feed uses.

Stations are identified by their `stop_code`, falling back to `stop_id` where a feed does not give
one. That is the identifier queries are made with and journeys are returned in. A feed that gives
two stations the same `stop_code` is rejected when the timetable is created, rather than silently
planning them as the same place.

The trips a journey hands back are the feed's own, so a leg's stop times carry the feed's `stop_id`
(the platform, where the feed identifies one) and include the passing points between the stop
boarded at and the stop alighted at. `network["stations"]` maps a stop to the station the algorithm
planned it as.

## Dates

A footpath may be limited to a first date, a last date and days of the week, and every query takes
only those open on the date it searches. After midnight of that search a footpath must be open on the
next date too, and is otherwise shut from 24:00; one open on the next date but not on the date
searched is not used; past 48:00 every footpath is shut. A search that runs on into the next day
takes that day's footpaths. It runs on only where nothing is found, so a journey of one day that
arrives after midnight is returned even where a train of the next would arrive sooner.

A footpath with a `start_time` and `end_time` can be set off on from the one to the other, both
included. A passenger there while it is closed waits for it to next open, that day or the next, and
sets off then. The hours repeat daily, so 24:10 is read as 00:10. One open by 00:01 until 23:58 or
later has no hours.

The times listed for a journey leave out interchange time: they are those of walking straight on
from one leg to the next.

The timetable holds a calendar for a fixed period, taken from `feed_info.txt` where the feed gives
one and 120 days from today where it does not. Planning for a date outside that period returns an
`Error` rather than quietly finding nothing.

## Performance

`test/performance.lin` of raptor-lin 0.5.0 against the same steps on
[raptor](https://github.com/planarnetwork/raptor) at commit 3f1867f: 24 group queries at 10:00, three
times over. Both return 90 journeys. Load is reading the feed and pre-processing builds the network and
the query. Planning is the 72 plans, each printing its own time. The feed and the network are still held
when the last time is taken, so releasing them is not counted.

|                  | raptor-lin | original (Node) |
|------------------|-----------:|----------------:|
| Load the feed    |     998 ms |         3270 ms |
| Pre-processing   |     632 ms |         1010 ms |
| Planning         |     228 ms |          440 ms |
| Peak memory      |     496 MB |          799 MB |

GB rail feed built on 30 December 2026, planning 12 January 2027. Median of seven runs of each, taken in
turn on 31 December 2026 on an AMD Ryzen Threadripper 9980X (64 cores) with Linux 7.0, Lin 2.3.1 and
Node 26.15.1, at a load below 6. Planning varies from run to run, between 224 and 294 ms here and 336
and 444 ms for the original.

```sh
LIN_LINKER=system lin run test/performance.lin -- gtfs.zip 2027-01-12
```

## Differences from the original

- A class is a record with functions that take it first: `new DepartAfterQuery(network, factory)`
  is `createDepartAfterQuery(network, getResults)`, and `query.plan(...)` reads the same.
- A results factory and a journey filter are functions.
- What the original throws, the port returns as an `Error`.
- There is no `SharedMemory`, `AsyncPlanner`, `worker/`, `PlannerClient`, `PlannerHost` or
  `Protocol`: threads share a frozen network, and there is no browser build. The loader reads no
  `Response` or `Blob`.
- Journeys of more than three days are stitched together in day order.

## Contributing

```sh
git clone https://github.com/planarnetwork/raptor-lin
cd raptor-lin
scripts/packages.sh install
lin fmt --check src test
lin test src
```

`test/compare` compares the port's journeys with the original's on a real feed.

## License

This software is licensed under [GNU GPLv3](https://www.gnu.org/licenses/gpl-3.0.en.html).
