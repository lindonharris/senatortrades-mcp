// Congressional Intelligence API tool definitions for standalone MCP server.
//
// Reconciled 2026-07-07 against the live production API contract
// (apps/portfolio/packages/platform/src/openapi.ts, the source of truth) and
// verified end-to-end against https://api.firmhound.com with a real
// congressapi subscription. The endpoints below are the actual server
// routes; there is no per-legislator/committee/sector query support on the
// backend today, so tools that implied that (search_senate_trades,
// get_committee_trades, get_senator_trading_profile,
// get_congressional_sector_positions, get_annual_trading_summary) were
// removed rather than shipped against endpoints that 404.

export type JsonSchemaProperty = {
  type: string;
  description?: string;
  enum?: string[];
  default?: unknown;
  items?: JsonSchemaProperty;
};

export type JsonSchema = {
  type: 'object';
  required?: string[];
  properties: Record<string, JsonSchemaProperty>;
};

export type ToolDefinition = {
  name: string;
  description: string;
  inputSchema: JsonSchema;
  productId: string;
  endpoint: string;
};

const cursorPagedProps: Record<string, JsonSchemaProperty> = {
  limit: {
    type: 'number',
    default: 50,
    description: 'Maximum number of records to return (default 50, max 200).',
  },
  since: {
    type: 'string',
    description:
      'Return only records created at or after this timestamp. ISO 8601 date-time ' +
      '(e.g. "2026-06-01T00:00:00Z"). Compared against the record\'s disclosure/creation ' +
      'timestamp, not the underlying transaction/event date. Omit for the most recent records.',
  },
  cursor: {
    type: 'string',
    description:
      'Opaque pagination cursor from a previous response\'s `next_cursor` field. ' +
      'Omit for the first page.',
  },
};

export const tools: ToolDefinition[] = [
  {
    name: 'get_senate_trades',
    description:
      'Get congressional stock trade alerts (ticker-bearing transactions) from Senate and House ' +
      'periodic transaction report (PTR) filings. Returns a paginated feed sorted by disclosure ' +
      'date descending, each record carrying senator/filer name, ticker, transaction type, ' +
      'dollar-range amount, asset details, filing date, and disclosure lag in its `metadata` field. ' +
      'Available on any active Congressional Intelligence API subscription tier.',
    inputSchema: {
      type: 'object',
      properties: cursorPagedProps,
    },
    productId: 'congress',
    endpoint: 'trades',
  },
  {
    name: 'get_lobbying_disclosures',
    description:
      'Get federal lobbying disclosure filings (LD-1/LD-2 registrations and reports). Returns a ' +
      'paginated feed sorted by disclosure date descending, each record carrying registrant and ' +
      'client name, lobbying amount, filing period, issue areas, and specific issues summary in ' +
      'its `metadata` field. Available on any active Congressional Intelligence API subscription tier.',
    inputSchema: {
      type: 'object',
      properties: cursorPagedProps,
    },
    productId: 'congress',
    endpoint: 'lobbying',
  },
  {
    name: 'get_federal_register_rules',
    description:
      'Get Federal Register rules and notices (proposed rules, final rules, and agency notices). ' +
      'Returns a paginated feed sorted by publication date descending, each record carrying the ' +
      'RIN, agency, and a link to the full text in its `metadata` field. Available on any active ' +
      'Congressional Intelligence API subscription tier.',
    inputSchema: {
      type: 'object',
      properties: cursorPagedProps,
    },
    productId: 'congress',
    endpoint: 'rules',
  },
  {
    name: 'get_congressional_intelligence_joins',
    description:
      'Get the cross-joined Congressional Intelligence view: senate trades matched against ' +
      'lobbying disclosures and Federal Register rules touching the same tickers/issue areas, ' +
      'for spotting potential information-advantage patterns. Each row carries the trade ' +
      '(senator, ticker, transaction type, amount range, date) plus matched `lobbying` and ' +
      '`rules` arrays (nullable if no match). Scale-tier subscriptions get full pagination; ' +
      'starter and growth tiers get a fixed 3-row preview with `preview: true` and an ' +
      '`upgrade_url` in the response.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          default: 50,
          description:
            'Maximum rows to return (default 50, max 200). Ignored for starter/growth tiers, ' +
            'which are capped at a 3-row preview regardless of this value.',
        },
        cursor: {
          type: 'string',
          description:
            'Opaque pagination cursor from a previous response\'s `next_cursor` field. ' +
            'Scale tier only; ignored on starter/growth preview responses.',
        },
      },
    },
    productId: 'congress',
    endpoint: 'joins',
  },
];
