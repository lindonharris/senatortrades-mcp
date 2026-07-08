# @firmhound/senatortrades-mcp

Standalone MCP server for the Firmhound Congressional Intelligence API: senate stock trading
disclosures, federal lobbying filings, and Federal Register rules, cross-joined for
information-advantage detection.

## Tools

- **get_senate_trades** - Congressional stock trade alerts from Senate/House PTR filings (ticker, senator, transaction type, amount range, disclosure lag)
- **get_lobbying_disclosures** - Federal lobbying disclosure filings (registrant, client, amount, issue areas)
- **get_federal_register_rules** - Federal Register rules and notices (RIN, agency, publication date)
- **get_congressional_intelligence_joins** - Senate trades cross-joined against matching lobbying disclosures and Federal Register rules (full access on scale tier; 3-row preview on starter/growth)

All four tools support cursor-based pagination (`limit`, `since`, `cursor`) matching the live
`/v2/congress/*` endpoints. Requires an active Congressional Intelligence API (`congressapi`)
subscription — see https://senatortrades.com/pricing for tiers.

## Install

This package is **not published to npm** for this launch. That's a
deliberate decision, not a placeholder pending a future release — install by
cloning this repo and building locally.

```bash
git clone <this-repo-url> senatortrades-mcp
cd senatortrades-mcp
npm install   # no-op today (zero external dependencies), kept for an idiomatic workflow
npm run build # runs `tsc` per package.json, producing dist/index.js
```

Note: `dist/` is gitignored and not committed, so `npx github:<owner>/<repo>`
will not work out of the box today — npx would try to run the `bin` entry
(`dist/index.js`) immediately without running the build step first, and that
file will not exist in a fresh clone. If the maintainers later decide to
commit `dist/` to this repo, npx-from-git could become a possible future
install option, but it is not usable today.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `FIRMHOUND_API_KEY` | Yes | Your Firmhound API key (fp_ prefix) |
| `FIRMHOUND_API_URL` | No | API base URL (default: https://api.firmhound.com) |

## Claude Desktop Configuration

Add to your `claude_desktop_config.json`. Substitute the absolute path below
with wherever you cloned and built this repo (i.e. the `dist/index.js`
produced by `npm run build`):

```json
{
  "mcpServers": {
    "senatortrades": {
      "command": "node",
      "args": ["/absolute/path/to/senatortrades-mcp/dist/index.js"],
      "env": {
        "FIRMHOUND_API_KEY": "fp_your_key_here"
      }
    }
  }
}
```
