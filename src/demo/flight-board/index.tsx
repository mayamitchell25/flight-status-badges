import { Bar, Collapse, Stage, Window, type Act } from "../kit";
import { StatusBadge } from "../../components/StatusBadge/StatusBadge";
import type { FlightStatus } from "../../components/StatusBadge/config";
import "./board.css";

// A departures board where status badges enter and leave with their flights.
// Built from Stageshow's dark-hero gold (a row opening at the top of a list,
// its status changing on its own pill), in the light theme of the badges.
//
// Two scenes, each a different outcome, so the loop is not one beat twice:
// 1. LH 401 arrives on top, On time (its badge enters with the check).
//    BA 117 turns Departed and leaves; LH 401 turns Boarding.
// 2. BA 117 is back on the board as tomorrow's flight, arriving Delayed.
//    LH 401 turns Departed and leaves; BA 117 turns Boarding.
// The board then shows BA 117 Boarding on top, exactly the opening frame,
// so the seam is a snap between two identical rows (one above LH 401's
// closed slot, one below it). Statuses reset only while a row is closed.
//
// Real strings: the title, and each flight's number, city and time. The
// other rows are placeholders at real line heights.

type S = {
  /** BA 117 in the slot below LH 401 (the opening row) */
  aLow: boolean;
  aLowStatus: FlightStatus;
  /** LH 401 */
  b: boolean;
  bStatus: FlightStatus;
  /** BA 117 in the slot above LH 401 (scene 2) */
  aHigh: boolean;
  aHighStatus: FlightStatus;
  /** Bumped when a row opens, so its badge mounts and plays its entrance */
  bKey: number;
  aHighKey: number;
};

const initial: S = {
  aLow: true,
  aLowStatus: "boarding",
  b: false,
  bStatus: "on-time",
  aHigh: false,
  aHighStatus: "delayed",
  bKey: 0,
  aHighKey: 0,
};

async function script(a: Act<S>) {
  await a.wait(1000);

  // Scene 1: LH 401 arrives, BA 117 departs and leaves
  a.mark("arrive");
  a.put((s) => ({ b: true, bStatus: "on-time", bKey: s.bKey + 1 }));
  await a.wait(1500);
  a.mark("depart");
  a.put({ aLowStatus: "departed" });
  await a.wait(1500);
  a.mark("leave");
  a.put({ aLow: false });
  await a.wait(1000);
  a.put({ bStatus: "boarding" });
  // BA 117's slot is closed: put it back to Boarding where nobody sees it
  await a.wait(1200);
  a.put({ aLowStatus: "boarding" });

  // Scene 2: BA 117 arrives Delayed, LH 401 departs and leaves
  await a.wait(400);
  a.put((s) => ({ aHigh: true, aHighStatus: "delayed", aHighKey: s.aHighKey + 1 }));
  await a.wait(1900);
  a.put({ bStatus: "departed" });
  await a.wait(1500);
  a.put({ b: false });
  await a.wait(1000);
  a.put({ aHighStatus: "boarding" });
  await a.wait(1800);

  // The board now matches the opening frame: swap the twin rows unseen
  await a.snap({ aHigh: false, aHighStatus: "delayed", aLow: true, bStatus: "on-time", bKey: 0, aHighKey: 0 });
}

const FILLER = [
  { code: 38, city: 112, time: 30, pill: 92 },
  { code: 42, city: 86, time: 30, pill: 104 },
  { code: 36, city: 128, time: 30, pill: 88 },
  { code: 40, city: 98, time: 30, pill: 100 },
];

export default function FlightBoard() {
  return (
    <Stage<S>
      width={760}
      height={440}
      compact={{ below: 760, width: 358, height: 300 }}
      initial={initial}
      poster={{ ...initial, b: true, bStatus: "on-time", aLowStatus: "departed" }}
      script={script}
      className="fb"
    >
      {(s, _rect, layout) => (
        <Window className="fb-win" sidebarWidth={168} sidebar={layout === "compact" ? undefined : <Side />}>
          <div className="fb-body">
            <div className="fb-head">
              <div className="fb-title">Departures</div>
              <Bar w={72} h={7} tone={2} />
            </div>
            <div className="fb-list">
              <Collapse open={s.aHigh}>
                <Flight code="BA 117" city="London Heathrow" time="14:05" status={s.aHighStatus} badgeKey={s.aHighKey} />
              </Collapse>
              <Collapse open={s.b}>
                <Flight code="LH 401" city="Frankfurt" time="14:20" status={s.bStatus} badgeKey={s.bKey} />
              </Collapse>
              <Collapse open={s.aLow}>
                <Flight code="BA 117" city="London Heathrow" time="14:05" status={s.aLowStatus} badgeKey={0} />
              </Collapse>
              {FILLER.map((f, i) => (
                <div key={i} className="fb-row fb-row--filler">
                  <Bar w={f.code} h={8} tone={2} />
                  <Bar w={f.city} h={8} tone={1} />
                  <Bar w={f.time} h={7} tone={1} />
                  <Bar w={f.pill} h={30} r={15} tone={1} />
                </div>
              ))}
            </div>
          </div>
        </Window>
      )}
    </Stage>
  );
}

function Flight({
  code,
  city,
  time,
  status,
  badgeKey,
}: {
  code: string;
  city: string;
  time: string;
  status: FlightStatus;
  badgeKey: number;
}) {
  return (
    <div className="fb-row">
      <span className="fb-code">{code}</span>
      <span className="fb-city">{city}</span>
      <span className="fb-time">{time}</span>
      {/* A new key mounts the badge as its row opens, so it plays its entrance */}
      <span className="fb-status">
        <StatusBadge key={badgeKey} status={status} />
      </span>
    </div>
  );
}

function Side() {
  return (
    <nav className="fb-side">
      {[64, 88, 52, 76, 60].map((w, i) => (
        <span key={i} className="fb-nav" data-active={i === 0 || undefined}>
          <Bar w={12} h={12} r={3} tone={i === 0 ? 4 : 2} />
          <Bar w={w} h={6} tone={i === 0 ? 4 : 2} />
        </span>
      ))}
    </nav>
  );
}
