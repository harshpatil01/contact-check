import { parse, audit, sample } from "./contacts.mjs";

// Hero "import preview": validates the fictional sample one row at a time,
// using the same audit() as the review list. Text is set with textContent.
const STEP_MS = 900;
const HOLD_STEPS = 4;
const rows = audit(parse(sample));
const body = document.getElementById("import-rows");
const fill = document.getElementById("import-fill");
const step = document.getElementById("import-step");
const pause = document.getElementById("import-pause");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let done = 0,
  timer = 0,
  paused = false;

function status(r) {
  if (r.flags.length) return [r.flags[0], "bad"];
  if (r.links.length) {
    const g = r.links[0];
    const other = g.ids.find((id) => id !== r.id);
    return [g.type + " matches #" + other, "dup"];
  }
  return ["Ready", ""];
}
function cell(text, sub) {
  const td = document.createElement("td");
  const b = document.createElement("b");
  b.textContent = text;
  td.append(b);
  if (sub !== undefined) {
    const s = document.createElement("small");
    s.textContent = sub;
    td.append(s);
  }
  return td;
}
function paint() {
  const shown = Math.min(done, rows.length);
  body.replaceChildren();
  rows.forEach((r, i) => {
    const tr = document.createElement("tr");
    const id = document.createElement("td");
    id.textContent = r.id;
    const checked = i < shown;
    if (!checked) tr.className = "pending";
    else if (i === shown - 1) tr.className = "just";
    const [label, tone] = checked ? status(r) : ["Waiting", "wait"];
    const tag = document.createElement("span");
    tag.className = "tag " + tone;
    tag.textContent = label;
    const st = document.createElement("td");
    st.append(tag);
    tr.append(id, cell(r.name || "—", r.email || r.phone || "no details"), st);
    body.append(tr);
  });
  fill.style.width = (shown / rows.length) * 100 + "%";
  const issues = rows
    .slice(0, shown)
    .filter((r) => r.flags.length || r.links.length).length;
  step.textContent =
    shown + " of " + rows.length + " checked · " + issues + " to review";
}
function tick() {
  done = done >= rows.length + HOLD_STEPS ? 0 : done + 1;
  paint();
}
function sync() {
  clearInterval(timer);
  pause.hidden = reduced.matches;
  pause.textContent = paused ? "Play" : "Pause";
  if (reduced.matches) {
    done = rows.length;
    paint();
    return;
  }
  if (!paused && !document.hidden) timer = setInterval(tick, STEP_MS);
}
pause.addEventListener("click", () => {
  paused = !paused;
  sync();
});
reduced.addEventListener("change", sync);
document.addEventListener("visibilitychange", sync);
done = 3;
paint();
sync();
