import test from "node:test";
import assert from "node:assert/strict";
import { parse, audit, csv, sample } from "../docs/contacts.mjs";
test("groups both sides without merging names or empty values", () => {
  const rows = audit(parse(sample));
  assert.equal(rows.length, 8);
  assert.equal(rows.filter((r) => r.links.length).length, 4);
  assert.deepEqual(rows[1].links[0].ids, [1, 2]);
  assert.deepEqual(rows[3].links[0].ids, [3, 4]);
  assert.deepEqual(rows[4].flags, ["Check email"]);
});
test("removing a duplicate and restoring it recomputes flags", () => {
  const rows = parse(sample);
  assert.equal(audit(rows.slice(1))[0].links.length, 0);
  assert.equal(audit(rows)[1].links.length, 1);
});
test("accepts quoted fields, tabs and optional fields", () => {
  assert.equal(
    parse('email,name\na@example.com,"Reed, Mia"')[0].name,
    "Reed, Mia",
  );
  assert.equal(parse("Name\tPhone\nTom\t12345678")[0].email, "");
  assert.equal(parse("Name;Email\nTom;t@example.com")[0].name, "Tom");
});
test("rejects extra columns, wrong lengths and unclosed quotes", () => {
  for (const t of ["name,email,id\nx,y,2", "name,email\nx", 'name,email\n"x,y'])
    assert.throws(() => parse(t));
});
test("escapes quotes and prefixes formula-like cells", () => {
  assert.equal(
    csv([{ name: 'M "Lee"', email: "=test", phone: "+12345678" }]).split(
      "\r\n",
    )[1],
    `"M ""Lee""","'=test","'+12345678"`,
  );
});
