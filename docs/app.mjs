import { parse, audit, csv, sample } from "./contacts.mjs";
const el = (id) => document.getElementById(id);
function node(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
function button(title, fn) {
  const b = node("button", title);
  b.onclick = fn;
  return b;
}
let data = parse(sample),
  source = "Fictional sample",
  filter = 0,
  limit = 20,
  editing,
  version = 0;
const excluded = new Set();
const kept = () => data.filter((r) => !excluded.has(r.id));
function render() {
  const active = audit(kept()),
    removed = data.filter((r) => excluded.has(r.id));
  const lists = [
    active,
    active.filter((r) => r.links.length),
    active.filter((r) => r.flags.length),
    removed,
  ];
  const labels = ["Kept", "Shared details", "Quality issues", "Excluded"];
  el("filters").replaceChildren();
  lists.forEach((list, i) => {
    const b = button(labels[i], () => {
      filter = i;
      limit = 20;
      el("query").value = "";
      render();
      el("filters").children[i].focus({ preventScroll: true });
    });
    b.append(node("strong", list.length));
    b.setAttribute("aria-pressed", i === filter);
    el("filters").append(b);
  });
  el("source").textContent =
    source + " · " + active.length + " of " + data.length + " kept";
  el("save").disabled = !active.length;
  const q = el("query").value.trim().toLowerCase();
  const shown = lists[filter].filter((r) =>
    [r.name, r.email, r.phone, "#" + r.id].some((s) =>
      s.toLowerCase().includes(q),
    ),
  );
  el("count").textContent = labels[filter] + " · " + shown.length;
  el("rows").replaceChildren();
  if (!shown.length)
    el("rows").append(
      node(
        "p",
        "No contacts in this view. Choose another filter or clear your search.",
      ),
    );
  for (const r of shown.slice(0, limit)) {
    const card = node("article", ""),
      person = node("div", ""),
      issues = node("div", ""),
      actions = node("div", "");
    person.append(
      node("strong", "#" + r.id + " · " + (r.name || "No name")),
      node("p", [r.email, r.phone].filter(Boolean).join(" · ")),
    );
    if (filter === 3) issues.textContent = "Excluded from export";
    else {
      for (const link of r.links) {
        const others = link.ids.filter((id) => id !== r.id);
        issues.append(
          node(
            "span",
            link.type +
              " matches " +
              others
                .slice(0, 3)
                .map((id) => "#" + id)
                .join(", ") +
              (others.length > 3 ? " +" + (others.length - 3) + " more" : ""),
          ),
        );
      }
      for (const issue of r.flags) issues.append(node("span", issue));
      if (!issues.children.length) issues.append(node("small", "No flags"));
      actions.append(
        button("Edit", () => {
          editing = r.id;
          for (const k of ["name", "email", "phone"]) el(k).value = r[k];
          el("edit").showModal();
        }),
      );
    }
    actions.append(
      button(filter === 3 ? "Restore" : "Exclude", () => {
        if (excluded.has(r.id)) excluded.delete(r.id);
        else excluded.add(r.id);
        render();
      }),
    );
    card.append(person, issues, actions);
    el("rows").append(card);
  }
  el("more").hidden = shown.length <= limit;
}
function replace(rows, label) {
  data = rows;
  source = label;
  excluded.clear();
  filter = 0;
  limit = 20;
  el("query").value = "";
  render();
}
el("reset").onclick = () => replace(parse(sample), "Fictional sample");
el("more").onclick = () => {
  limit += 20;
  render();
};
el("query").oninput = () => {
  limit = 20;
  render();
};
el("open").onclick = () => el("dialog").showModal();
el("cancel").onclick = () => el("dialog").close();
el("back").onclick = () => el("edit").close();
el("edit").onclose = () => {
  for (const k of ["name", "email", "phone"]) el(k).value = "";
};
el("update").onclick = () => {
  const row = data.find((r) => r.id === editing);
  for (const k of ["name", "email", "phone"]) row[k] = el(k).value.trim();
  el("edit").close();
  render();
};
el("dialog").onclose = () => {
  version++;
  el("text").value = "";
  el("file").value = "";
  el("error").textContent = "";
};
el("apply").onclick = async () => {
  const file = el("file").files[0],
    text = el("text").value,
    id = ++version;
  try {
    if (file && text.trim()) throw Error("Choose one file or paste a table.");
    if (file?.size > 1000000) throw Error("Choose a file under 1 MB.");
    const raw = file ? await file.text() : text;
    if (id !== version || !el("dialog").open) return;
    replace(parse(raw), "Imported list");
    el("dialog").close();
  } catch (e) {
    if (id === version) el("error").textContent = e.message;
  }
};
el("save").onclick = () => {
  const a = node("a", "");
  a.href = URL.createObjectURL(
    new Blob([csv(kept())], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "reviewed-contacts.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
render();
