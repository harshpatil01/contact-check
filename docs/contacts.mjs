export const sample = `Name,Email,Phone
Mia Reed,mia@example.com,+1 202 555 0102
M. Reed,MIA@example.com,
Kai Silva,kai@example.org,+1 202 555 0154
Lina Park,lina@example.org,+1 (202) 555-0154
Alex Hill,alex@,
Noa Lee,noa@example.net,+1 202 555 0128
Jo Cooper,jo@example.org,
Sky Davis,sky@example.com,+1 202 555 0186`;
function split(line, sep) {
  const fields = [];
  let quoted = false,
    cell = "",
    closed = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && quoted && line[i + 1] === '"') {
      cell += '"';
      i++;
    } else if (c === '"' && quoted) {
      quoted = false;
      closed = true;
    } else if (c === sep && !quoted) {
      fields.push(cell.trim());
      cell = "";
      closed = false;
    } else if (c === '"' && !cell.trim() && !closed) {
      quoted = true;
      cell = "";
    } else if (!quoted && (c === '"' || (closed && c.trim())))
      throw Error("Check quotes. Each contact must fit on one line.");
    else cell += c;
  }
  if (quoted) throw Error("Check quotes. Each contact must fit on one line.");
  return [...fields, cell.trim()];
}
export function parse(text) {
  if (text.length > 500000) throw Error("Use at most 500,000 characters.");
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((x) => x.trim());
  if (lines.length < 2 || lines.length > 2001)
    throw Error("Include a header and 1–2,000 contacts.");
  const sep = ["\t", ";", ","].find((c) => lines[0].includes(c));
  if (!sep) throw Error("Separate columns with commas, semicolons or tabs.");
  const headers = split(lines[0], sep).map((k) => k.toLowerCase());
  const names = ["name", "email", "phone"];
  if (
    !headers.includes("name") ||
    headers.length < 2 ||
    new Set(headers).size !== headers.length ||
    headers.some((k) => !names.includes(k))
  )
    throw Error(
      "Use only Name, Email and Phone. Include Name and at least one other column.",
    );
  return lines.slice(1).map((line, i) => {
    const values = split(line, sep);
    if (values.length !== headers.length || values.some((v) => v.length > 250))
      throw Error(
        "Check column count or long fields in record " + (i + 1) + ".",
      );
    return {
      id: i + 1,
      ...Object.fromEntries(
        names.map((k) => [k, values[headers.indexOf(k)] || ""]),
      ),
    };
  });
}
const validEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const phoneKey = (s) => s.replace(/[ ().-]/g, "");
const validPhone = (s) => /^\+?\d{7,15}$/.test(phoneKey(s));
export function audit(rows) {
  const groups = new Map();
  const records = rows.map((row) => {
    const flags = [];
    if (!row.name) flags.push("Missing name");
    if (!row.email && !row.phone) flags.push("No contact details");
    if (row.email && !validEmail(row.email)) flags.push("Check email");
    if (row.phone && !validPhone(row.phone)) flags.push("Check phone");
    return { ...row, flags, links: [] };
  });
  for (const r of records) {
    for (const [type, key] of [
      ["Email", validEmail(r.email) && r.email.toLowerCase()],
      ["Phone", validPhone(r.phone) && phoneKey(r.phone)],
    ]) {
      if (!key) continue;
      const id = type + key;
      if (!groups.has(id)) groups.set(id, { type, ids: [] });
      const group = groups.get(id);
      group.ids.push(r.id);
      r.links.push(group);
    }
  }
  return records.map((r) => ({
    ...r,
    links: r.links.filter((g) => g.ids.length > 1),
  }));
}
export function csv(rows) {
  const quote = (s) =>
    '"' + (/^[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  return [
    "Name,Email,Phone",
    ...rows.map((r) => [r.name, r.email, r.phone].map(quote).join(",")),
  ].join("\r\n");
}
