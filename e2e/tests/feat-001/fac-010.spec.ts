import { expect, test } from '@playwright/test';

test('The preview root serves the built app shell and assets', { tag: ['@FEAT-001', '@FAC-010'] }, async ({ request }) => {
  let body = '';
  let assetUrls: string[] = [];

  await test.step('When an HTTP client requests GET /', async () => {
    const response = await request.get('/');
    expect(response.ok()).toBe(true);
    body = await response.text();
  });

  await test.step('Then the response is successful', async () => {
    expect(body.length).toBeGreaterThan(0);
  });

  await test.step('And the response body is the built app shell', async () => {
    expect(body).toContain('<div id="root">');
    expect(body).toContain('/assets/');
    assetUrls = Array.from(body.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g), (match) => match[1]);
    expect(assetUrls.length).toBeGreaterThan(0);
  });

  await test.step('And each recorded asset URL from the shell loads successfully', async () => {
    for (const assetUrl of assetUrls) {
      const response = await request.get(assetUrl);
      expect(response.ok()).toBe(true);
    }
  });
});

test('Missing assets and health endpoints follow the host contract', { tag: ['@FEAT-001', '@FAC-010'] }, async ({ request }) => {
  let responseStatus = 0;
  let responseJson: unknown = null;

  await test.step('When an HTTP client requests a missing asset', async () => {
    const response = await request.get('/assets/definitely-missing-playwright-asset.js');
    responseStatus = response.status();
  });

  await test.step('Then the response status is 404', async () => {
    expect(responseStatus).toBe(404);
  });

  await test.step('When an HTTP client requests GET /health', async () => {
    const response = await request.get('/health');
    responseStatus = response.status();
    responseJson = await response.json();
  });

  await test.step('Then the response status is 200', async () => {
    expect(responseStatus).toBe(200);
  });

  await test.step('And the response body is JSON with status ok', async () => {
    expect(responseJson).toEqual({ status: 'ok' });
  });

  await test.step('When an HTTP client requests GET /api/health', async () => {
    const response = await request.get('/api/health');
    responseStatus = response.status();
    responseJson = await response.json();
  });

  await test.step('Then the response status is 200', async () => {
    expect(responseStatus).toBe(200);
  });

  await test.step('And the response body is JSON with status ok', async () => {
    expect(responseJson).toEqual({ status: 'ok' });
  });
});
