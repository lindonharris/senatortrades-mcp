// MCP server: JSON-RPC 2.0 handler for Senator Trades standalone server.

import { tools } from './tools.js';
import type { ToolDefinition } from './tools.js';
import { getAuthContext } from './auth.js';
import type { AuthContext } from './auth.js';

type JsonRpcRequest = {
  jsonrpc: '2.0';
  id: string | number | null;
  method: string;
  params?: Record<string, unknown>;
};

type JsonRpcResponse = {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
};

function makeError(id: string | number | null, code: number, message: string, data?: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id, error: { code, message, data } };
}

function makeResult(id: string | number | null, result: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id, result };
}

const toolIndex = new Map<string, ToolDefinition>(tools.map(t => [t.name, t]));

async function executeTool(
  tool: ToolDefinition,
  args: Record<string, unknown>,
  auth: AuthContext
): Promise<unknown> {
  const { apiKey, apiUrl } = auth;

  let endpoint = tool.endpoint;
  for (const [k, v] of Object.entries(args)) {
    endpoint = endpoint.replace(`{${k}}`, encodeURIComponent(String(v)));
  }
  let url = `${apiUrl}/v2/${tool.productId}/${endpoint}`;

  const queryArgs: Record<string, string> = {};
  for (const [k, v] of Object.entries(args)) {
    if (v !== undefined && v !== null && !url.includes(`/${encodeURIComponent(String(v))}`)) {
      queryArgs[k] = String(v);
    }
  }
  const qs = new URLSearchParams(queryArgs).toString();
  if (qs) url += (url.includes('?') ? '&' : '?') + qs;

  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({
      error: { code: 'api_error', message: `HTTP ${res.status}` },
    }));
    const err = (errBody as Record<string, unknown>)?.error;
    const msg = (err as Record<string, unknown> | undefined)?.message ?? `HTTP ${res.status}`;
    throw new Error(String(msg));
  }

  return res.json();
}

export function createServer() {
  const auth = getAuthContext();

  // handleMessage returns the in-flight promise so callers (index.ts) can drain
  // pending tool calls before exiting on stdin 'end' -- without this, a tool call
  // whose fetch() hasn't resolved yet is silently dropped if stdin closes early.
  function handleMessage(rawLine: string): Promise<void> {
    let req: JsonRpcRequest;
    try {
      req = JSON.parse(rawLine) as JsonRpcRequest;
    } catch {
      process.stdout.write(JSON.stringify(makeError(null, -32700, 'Parse error')) + '\n');
      return Promise.resolve();
    }

    return dispatch(req).then(response => {
      process.stdout.write(JSON.stringify(response) + '\n');
    }).catch(err => {
      process.stdout.write(
        JSON.stringify(makeError(req.id ?? null, -32603, 'Internal error', String(err))) + '\n'
      );
    });
  }

  async function dispatch(req: JsonRpcRequest): Promise<JsonRpcResponse> {
    const { id, method, params } = req;

    switch (method) {
      case 'initialize':
        return makeResult(id, {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: '@firmhound/senatortrades-mcp', version: '1.0.0' },
        });

      case 'tools/list': {
        const listed = tools.map(t => ({
          name: t.name,
          description: t.description,
          inputSchema: t.inputSchema,
        }));
        return makeResult(id, { tools: listed });
      }

      case 'tools/call': {
        const toolName = params?.name as string | undefined;
        const toolArgs = (params?.arguments ?? {}) as Record<string, unknown>;

        if (!toolName) {
          return makeError(id, -32602, 'Invalid params: name is required');
        }

        const tool = toolIndex.get(toolName);
        if (!tool) {
          return makeError(id, -32602, `Unknown tool: ${toolName}`);
        }

        try {
          const result = await executeTool(tool, toolArgs, auth);
          return makeResult(id, {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          });
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          return makeResult(id, {
            content: [{ type: 'text', text: message }],
            isError: true,
          });
        }
      }

      case 'ping':
        return makeResult(id, {});

      case 'notifications/initialized':
        return makeResult(id, {});

      default:
        return makeError(id, -32601, `Method not found: ${method}`);
    }
  }

  return { handleMessage };
}
