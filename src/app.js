import { createServer } from 'node:http';
import { AppError, ValidationError } from './errors.js';
import { LIMITS } from './rules.js';

async function readJson(request) {
  request.setEncoding('utf8');
  let raw = '';
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= LIMITS.bodyMaxChars) {
      raw += chunk;
    }
  }
  if (size > LIMITS.bodyMaxChars) {
    throw new ValidationError('Запит завеликий');
  }
  let body;
  try {
    body = JSON.parse(raw || '{}');
  } catch {
    throw new ValidationError('Тіло запиту має бути коректним JSON');
  }
  if (body === null || typeof body !== 'object') {
    throw new ValidationError('Тіло запиту має бути обʼєктом JSON');
  }
  return body;
}

function send(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function sendError(response, error) {
  if (error instanceof AppError) {
    send(response, error.status, { error: error.code, message: error.message });
    return;
  }
  console.error(error);
  send(response, 500, { error: 'internal', message: 'Внутрішня помилка сервера' });
}

const ROUTES = [
  {
    method: 'GET',
    path: /^\/api\/sessions$/,
    status: 200,
    run: ({ schedule }, { query }) => schedule.listWeek(query.get('date')),
  },
  {
    method: 'POST',
    path: /^\/api\/sessions$/,
    status: 201,
    run: ({ schedule }, { body }) => schedule.createSession(body),
  },
  {
    method: 'POST',
    path: /^\/api\/members$/,
    status: 201,
    run: ({ members }, { body }) => members.register(body),
  },
  {
    method: 'POST',
    path: /^\/api\/sessions\/(\d+)\/bookings$/,
    status: 201,
    run: ({ bookings }, { id, body }) => bookings.book(id, body.memberId),
  },
  {
    method: 'DELETE',
    path: /^\/api\/bookings\/(\d+)$/,
    status: 200,
    run: ({ bookings }, { id }) => bookings.cancel(id),
  },
];

export function createApp(services) {
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      const route = ROUTES.find(
        ({ method, path }) => method === request.method && path.test(url.pathname),
      );
      if (!route) {
        send(response, 404, { error: 'not_found', message: 'Немає такої адреси' });
        return;
      }
      const [, id] = url.pathname.match(route.path);
      const body = request.method === 'POST' ? await readJson(request) : null;
      send(response, route.status, route.run(services, { id, body, query: url.searchParams }));
    } catch (error) {
      sendError(response, error);
    }
  });
}
