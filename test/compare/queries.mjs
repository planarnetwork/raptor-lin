// The queries of the original's test/performance.ts, the departure times they are run at and the
// range queries. queries.lin holds the same lists.

const london = [
  "EUS", "MYB", "STP", "PAD", "BFR", "CTK", "CST", "CHX", "LBG",
  "WAE", "VIC", "VXH", "WAT", "OLD", "MOG", "KGX", "LST", "FST"
];
const birmingham = ["BHM", "BMO", "BSW", "BHI"];
const manchester = ["MCO", "MAN", "MCV", "EXD"];
const liverpool = ["LVC", "LVJ", "LIV"];

export const groupQueries = [
  [["MRF", ...liverpool], ["NRW"]],
  [["TBW", "PDW"], ["HGS"]],
  [["PDW", "MRN"], liverpool],
  [["PDW", "AFK"], ["NRW"]],
  [["PDW"], birmingham],
  [["PNZ"], ["DIS"]],
  [["YRK"], ["DIS"]],
  [["WEY"], ["RDG"]],
  [["YRK"], ["NRW"]],
  [birmingham, manchester],
  [birmingham, ["EDB"]],
  [["COV", "RUG"], ["MAN", "MCV"]],
  [["YRK"], manchester],
  [["STA"], ["PBO"]],
  [["PNZ"], ["EDB"]],
  [["RDG"], ["IPS"]],
  [["DVP"], birmingham],
  [["BXB"], ["DVP"]],
  [manchester, ["CBW", "CBE"]],
  [manchester, london],
  [birmingham, london],
  [["ORP"], london],
  [["EDB"], london],
  [["CBE", "CBW"], london]
];

export const times = [5 * 3600, 10 * 3600, 17.5 * 3600, 23 * 3600];

export const filteredTimes = [10 * 3600];

export const rangeQueries = [
  ["NRW", "LST", 1, 86400],
  ["PNZ", "EDB", 1, 86400],
  ["YRK", "NRW", 7 * 3600, 12 * 3600],
  ["ORP", "EUS", 7 * 3600, 10 * 3600],
  ["BHM", "MAN", 16 * 3600, 20 * 3600],
  ["WEY", "RDG", 1, 86400]
];
