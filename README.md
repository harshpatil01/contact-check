# Contact Check

**CRM Data Quality & Validation**

Review contact lists before importing them into a CRM. The tool flags shared details and basic formatting problems while leaving decisions to the reviewer.

**Personal project** · AI-assisted browser extension inspired by my [archived C Address Book training project](https://github.com/harshpatil01/Address-Book). All built-in contacts are fictional. No training code or contact files are included.

[Open Contact Check](https://harshpatil01.github.io/contact-check/)

## Try it locally

Run from the repository root with Python 3, then visit [the local preview](http://127.0.0.1:4227/).

```sh
python3 -m http.server 4227 --bind 127.0.0.1 --directory docs
```

Run the tests with Node.js 22.

```sh
node --test tests/contacts.test.mjs
```

## Workflow

1. Start with eight sample contacts or import a CSV or pasted table. Use these headers in any order. Name is required along with Email or Phone.
2. Open Shared details to compare rows. Check each potential match before excluding it. Restore mistakes under Excluded.
3. Edit missing names and malformed details under Quality issues. Export saves every kept row, including any unresolved flags and rows hidden by filters.

```csv
Name,Email,Phone
Mia Reed,mia@example.com,+1 202 555 0102
M. Reed,MIA@example.com,
```

## Approach and limits

The interface in `docs/index.html`, `docs/style.css` and `docs/app.mjs` uses the parser and matching logic in `docs/contacts.mjs`. No build or external dependencies are required. The sample flags four records across two shared identifiers and one malformed email. These are review prompts. Shared numbers can belong to a team and formatting checks cannot establish whether an address exists.

Matching ignores email case and removes common phone separators without inferring country codes. The parser accepts commas, semicolons and tabs, one contact per line, up to 2,000 records, 250 characters per field, 500,000 characters in total and 1 MB per file. The export prefixes formula-like cells, including international numbers beginning with +, with an apostrophe. Check how your importer treats this prefix before use.

Data is processed locally. Resetting, replacing the list or reloading clears the working copy. Downloaded files remain on your device.

## Design lesson

Matching identifiers and deciding which record to keep are separate decisions. Recalculating after each edit makes it possible to review the effects of a change and undo exclusions.

MIT · See [LICENSE](LICENSE).
