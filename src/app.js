import { createServer } from 'node:http';
import { AppError, ValidationError } from './errors.js';

const BODY_LIMIT = 10_000;

async function readJson(request) {
  request.setEncoding('utf8');
  let raw = '';
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= BODY_LIMIT) {
      raw += chunk;
    }
  }
  if (size > BODY_LIMIT) {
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

export function createApp({ schedule, members, bookings }) {
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (request.method === 'GET' && url.pathname === '/api/sessions') {
        send(response, 200, schedule.listWeek(url.searchParams.get('date')));
      } else if (request.method === 'POST' && url.pathname === '/api/sessions') {
        send(response, 201, schedule.createSession(await readJson(request)));
      } else if (request.method === 'POST' && url.pathname === '/api/members') {
        send(response, 201, members.register(await readJson(request)));
      } else if (request.method === 'POST' && /^\/api\/sessions\/\d+\/bookings$/.test(url.pathname)) {
        const sessionId = url.pathname.split('/')[3];
        const body = await readJson(request);
        send(response, 201, bookings.book(sessionId, body.memberId));
      } else if (request.method === 'DELETE' && /^\/api\/bookings\/\d+$/.test(url.pathname)) {
        send(response, 200, bookings.cancel(url.pathname.split('/')[3]));
      } else {
        send(response, 404, { error: 'not_found', message: 'Немає такої адреси' });
      }
    } catch (error) {
      if (error instanceof AppError) {
        send(response, error.status, { error: error.code, message: error.message });
      } else {
        console.error(error);
        send(response, 500, { error: 'internal', message: 'Внутрішня помилка сервера' });
      }
    }
  });
}
