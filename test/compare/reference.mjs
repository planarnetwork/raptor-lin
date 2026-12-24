// Runs the comparison queries on the original and prints every journey in canonical text.
//
//   TZ=UTC node reference.mjs <raptor-journey-planner> <gtfs.zip> <yyyy-mm-dd>

import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { filteredTimes, groupQueries, rangeQueries, times } from "./queries.mjs";

const [modulePath, feedPath, day] = process.argv.slice(2);
const raptor = await import(pathToFileURL(path.join(path.resolve(modulePath), "dist/esm/index.js")).href);
const {
  createNetwork, loadGTFS, JourneyFactory, MultipleCriteriaFilter,
  GroupStationDepartAfterQuery, RangeQuery, ParallelRangeQuery
} = raptor;

const feed = await loadGTFS(fs.createReadStream(feedPath));
const network = createNetwork(feed);
const factory = new JourneyFactory();

// a query that has to search later days moves the date it is given, so each one gets its own
const date = () => new Date(day);

function show(journeys) {
  for (const journey of journeys) {
    console.log(`J ${journey.departureTime} ${journey.arrivalTime}`);

    for (const leg of journey.legs) {
      if (leg.stopTimes) {
        const calls = leg.stopTimes
          .map(s => `${s.stop}/${s.arrivalTime}/${s.departureTime}/${s.pickUp ? 1 : 0}${s.dropOff ? 1 : 0}`)
          .join(",");

        console.log(`L ${leg.origin} ${leg.destination} ${leg.trip.tripId} ${calls}`);
      }
      else {
        const end = leg.endTime >= 0x7fffffff ? "-" : leg.endTime;

        console.log(`T ${leg.origin} ${leg.destination} ${leg.duration} ${leg.startTime} ${end}`);
      }
    }
  }
}

const group = new GroupStationDepartAfterQuery(network, factory);
const filtered = new GroupStationDepartAfterQuery(network, factory, 3, [new MultipleCriteriaFilter()]);

for (const time of times) {
  for (const [origins, destinations] of groupQueries) {
    console.log(`Q group ${origins.join()} ${destinations.join()} ${time}`);
    show(group.plan(origins, destinations, date(), time));
  }
}

for (const time of filteredTimes) {
  for (const [origins, destinations] of groupQueries) {
    console.log(`Q filtered ${origins.join()} ${destinations.join()} ${time}`);
    show(filtered.plan(origins, destinations, date(), time));
  }
}

const range = new RangeQuery(network, factory, 3, [new MultipleCriteriaFilter()]);
const planners = Array.from({ length: 4 }, () => {
  const query = new GroupStationDepartAfterQuery(network, factory);

  return { plan: async (o, d, at, time) => query.plan(o, d, new Date(at), time) };
});
const parallel = new ParallelRangeQuery(network, planners, [new MultipleCriteriaFilter()]);

for (const [origin, destination, from, until] of rangeQueries) {
  console.log(`Q range ${origin} ${destination} ${from} ${until}`);
  show(range.plan(origin, destination, date(), from, until));
  console.log(`Q parallel ${origin} ${destination} ${from} ${until}`);
  show(await parallel.plan(origin, destination, date(), from, until));
}
