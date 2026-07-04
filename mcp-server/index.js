/**
 * BridgeMinds AI - Model Context Protocol (MCP) Server Component
 * 
 * DESIGN PRINCIPLES:
 * 1. Stdio Transport Protocol: Communicates via standard input/output (stdin/stdout)
 *    using line-delimited JSON-RPC 2.0 framing.
 * 2. Self-Contained and Zero-Dependency: Implemented using native Node.js ESM modules
 *    to ensure flawless execution without dependency load path issues.
 * 3. Safe Database Loop: Reads an offline queue cache file, performs validation,
 *    updates a simulated SQLite/JSON database file, and flushes synced items safely.
 * 
 * EXPORTED TOOLS:
 * - verify_integrity: Validates structure, fields, and types of the cache file.
 * - sync_offline_queue: Syncs pending/failed offline queries into mock_db.json.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Buffer to store incoming chunks from stdin
let stdinBuffer = '';

// Setup logging to stderr to prevent interference with stdout (which is used for JSON-RPC messages)
function logError(message) {
  process.stderr.write(`[MCP-ERROR] ${message}\n`);
}

function logInfo(message) {
  process.stderr.write(`[MCP-INFO] ${message}\n`);
}

/**
 * Sends a structured JSON-RPC response to stdout.
 * framed with a single trailing newline as per MCP specs.
 */
function sendResponse(id, result) {
  const response = {
    jsonrpc: '2.0',
    id: id,
    result: result
  };
  process.stdout.write(JSON.stringify(response) + '\n');
}

/**
 * Sends a JSON-RPC error response to stdout.
 */
function sendError(id, code, message) {
  const response = {
    jsonrpc: '2.0',
    id: id,
    error: {
      code: code,
      message: message
    }
  };
  process.stdout.write(JSON.stringify(response) + '\n');
}

/**
 * Tool execution handler.
 */
function handleToolCall(id, name, args) {
  logInfo(`Tool call received: ${name}`);

  if (name === 'verify_integrity') {
    const { cacheFilePath } = args;
    if (!cacheFilePath) {
      return sendError(id, -32602, 'Missing parameter: cacheFilePath');
    }

    const absoluteCachePath = path.resolve(cacheFilePath);
    
    // Safety check: verify path is within workspace boundaries
    if (!absoluteCachePath.startsWith(path.dirname(__dirname))) {
      return sendError(id, -32602, 'Path traversal detected. Path must be inside the workspace.');
    }

    try {
      if (!fs.existsSync(absoluteCachePath)) {
        return sendResponse(id, {
          content: [{
            type: 'text',
            text: JSON.stringify({
              valid: false,
              error: 'File does not exist.',
              recommendation: 'Create an offline session to generate the cache file.'
            }, null, 2)
          }],
          isError: true
        });
      }

      const fileData = fs.readFileSync(absoluteCachePath, 'utf-8');
      if (!fileData.trim()) {
        return sendResponse(id, {
          content: [{
            type: 'text',
            text: JSON.stringify({
              valid: true,
              itemCount: 0,
              message: 'Cache file is empty.'
            }, null, 2)
          }]
        });
      }

      const queue = JSON.parse(fileData);
      if (!Array.isArray(queue)) {
        return sendResponse(id, {
          content: [{
            type: 'text',
            text: JSON.stringify({
              valid: false,
              error: 'Root element is not a JSON Array.',
              recommendation: 'Format the queue file as a JSON array of query objects.'
            }, null, 2)
          }],
          isError: true
        });
      }

      // Check fields of elements
      const malformedItems = [];
      queue.forEach((item, index) => {
        if (!item.id || !item.query || !item.status || !item.timestamp) {
          malformedItems.push({ index, item });
        }
      });

      if (malformedItems.length > 0) {
        return sendResponse(id, {
          content: [{
            type: 'text',
            text: JSON.stringify({
              valid: false,
              error: `${malformedItems.length} malformed tasks found.`,
              malformedItems
            }, null, 2)
          }],
          isError: true
        });
      }

      return sendResponse(id, {
        content: [{
          type: 'text',
          text: JSON.stringify({
            valid: true,
            itemCount: queue.length,
            message: `Integrity check successful. All ${queue.length} items comply with the schema.`
          }, null, 2)
        }]
      });

    } catch (err) {
      logError(`Integrity check failed: ${err.message}`);
      return sendResponse(id, {
        content: [{
          type: 'text',
          text: JSON.stringify({
            valid: false,
            error: `Parsing error: ${err.message}`
          }, null, 2)
        }],
        isError: true
      });
    }
  }

  else if (name === 'sync_offline_queue') {
    const { cacheFilePath, dbFilePath } = args;
    if (!cacheFilePath) {
      return sendError(id, -32602, 'Missing parameter: cacheFilePath');
    }

    const absoluteCachePath = path.resolve(cacheFilePath);
    const targetDbPath = dbFilePath ? path.resolve(dbFilePath) : path.join(path.dirname(absoluteCachePath), 'mock_db.json');

    try {
      if (!fs.existsSync(absoluteCachePath)) {
        return sendError(id, -32602, `Offline cache file not found: ${cacheFilePath}`);
      }

      const fileData = fs.readFileSync(absoluteCachePath, 'utf-8');
      if (!fileData.trim()) {
        return sendResponse(id, {
          content: [{
            type: 'text',
            text: JSON.stringify({ success: true, syncedCount: 0, message: 'Queue is empty.' }, null, 2)
          }]
        });
      }

      const queue = JSON.parse(fileData);
      const pendingItems = queue.filter(item => item.status === 'pending' || item.status === 'failed');

      if (pendingItems.length === 0) {
        return sendResponse(id, {
          content: [{
            type: 'text',
            text: JSON.stringify({ success: true, syncedCount: 0, message: 'All items are already synced.' }, null, 2)
          }]
        });
      }

      // --- MOCK DATABASE UPDATE LOOP ---
      // Read or initialize the mock database store
      let dbStore = [];
      if (fs.existsSync(targetDbPath)) {
        try {
          const dbData = fs.readFileSync(targetDbPath, 'utf-8');
          dbStore = JSON.parse(dbData);
        } catch {
          dbStore = [];
        }
      }

      logInfo(`Processing ${pendingItems.length} items in mock database loop...`);
      
      // Safe transactional update loop
      const processedIds = [];
      for (const item of pendingItems) {
        // Double sync safety: verify item doesn't already exist in database
        const exists = dbStore.some(dbItem => dbItem.id === item.id);
        if (!exists) {
          dbStore.push({
            ...item,
            status: 'synced',
            syncedAt: new Date().toISOString()
          });
        }
        processedIds.push(item.id);
      }

      // Write changes to target database file safely
      fs.writeFileSync(targetDbPath, JSON.stringify(dbStore, null, 2), 'utf-8');

      // Update the client cache file state
      const updatedQueue = queue.map(item => {
        if (processedIds.includes(item.id)) {
          return { ...item, status: 'synced' };
        }
        return item;
      });

      fs.writeFileSync(absoluteCachePath, JSON.stringify(updatedQueue, null, 2), 'utf-8');

      return sendResponse(id, {
        content: [{
          type: 'text',
          text: JSON.stringify({
            success: true,
            syncedCount: pendingItems.length,
            message: `Synchronized ${pendingItems.length} queries successfully.`,
            syncedIds: processedIds
          }, null, 2)
        }]
      });

    } catch (err) {
      logError(`Sync failed: ${err.message}`);
      return sendError(id, -32603, `Sync execution failed: ${err.message}`);
    }
  }

  else {
    return sendError(id, -32601, `Tool not found: ${name}`);
  }
}

/**
 * Handles individual parsed JSON-RPC lines.
 */
function handleMessage(line) {
  try {
    const message = JSON.parse(line);
    const { jsonrpc, id, method, params } = message;

    if (jsonrpc !== '2.0') {
      return sendError(id || null, -32600, 'Invalid Request: version must be 2.0');
    }

    if (method === 'initialize') {
      return sendResponse(id, {
        protocolVersion: '2024-11-05',
        capabilities: {
          tools: {
            listChanged: false
          }
        },
        serverInfo: {
          name: 'setu-sync-mcp',
          version: '1.0.0'
        }
      });
    }

    if (method === 'tools/list') {
      return sendResponse(id, {
        tools: [
          {
            name: 'verify_integrity',
            description: 'Inspects and validates the JSON schema integrity of local offline-cache queries.',
            inputSchema: {
              type: 'object',
              properties: {
                cacheFilePath: {
                  type: 'string',
                  description: 'Absolute path to the offline cache JSON file.'
                }
              },
              required: ['cacheFilePath']
            }
          },
          {
            name: 'sync_offline_queue',
            description: 'Pipes cached student tasks to mock database. Safely handles duplicates and flushes statuses.',
            inputSchema: {
              type: 'object',
              properties: {
                cacheFilePath: {
                  type: 'string',
                  description: 'Absolute path to the offline cache JSON file.'
                },
                dbFilePath: {
                  type: 'string',
                  description: 'Absolute path to write mock DB items to.'
                }
              },
              required: ['cacheFilePath']
            }
          }
        ]
      });
    }

    if (method === 'tools/call') {
      const { name, arguments: args } = params || {};
      return handleToolCall(id, name, args);
    }

    // Default response for unhandled protocol methods
    if (id !== undefined) {
      return sendResponse(id, {});
    }

  } catch (err) {
    logError(`Parsing error: ${err.message}`);
    return sendError(null, -32700, `Parse error: ${err.message}`);
  }
}

// Subscribe to standard input stream (line-by-line reading)
process.stdin.on('data', chunk => {
  stdinBuffer += chunk.toString();
  let lines = stdinBuffer.split('\n');
  stdinBuffer = lines.pop(); // Keep partial line in buffer

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed) {
      handleMessage(trimmed);
    }
  }
});

logInfo('SetuSyncMCP Server initialized and listening on stdio...');
