import { createServer } from 'node:http';
import { AppError } from './errors.js';

async function readJson(request) {
  request.setEncoding('utf8');
  let raw = '';
  for await (const chunk of request) {
    raw += chunk;
  }
  return JSON.parse(raw || '{}');
}

function send(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

export function createApp({ schedule }) {
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (request.method === 'GET' && url.pathname === '/api/sessions') {
        send(response, 200, schedule.listWeek(url.searchParams.get('date')));
      } else if (request.method === 'POST' && url.pathname === '/api/sessions') {
        send(response, 201, schedule.createSession(await readJson(request)));
      } else {
        send(response, 404, { error: 'not_found', message: 'Немає такої адреси' });
      }
    } catch (error) {
      if (error instanceof AppError) {
        send(response, error.status, { error: error.code, message: error.message });
      } else {
        send(response, 500, { error: 'internal', message: error.message });
      }
    }
  });
}
