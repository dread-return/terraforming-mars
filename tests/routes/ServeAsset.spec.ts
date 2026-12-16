import path from 'path';
import {expect} from 'chai';
import fs from 'fs';
import {FileAPI, ServeAsset} from '../../src/server/routes/ServeAsset';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';
import {statusCode} from '../../src/common/http/statusCode';

class FileApiMock extends FileAPI {
  public constructor() {
    super();
  }
  public override readFile(path: string): Promise<Buffer> {
    return Promise.resolve(Buffer.from('data: ' + path));
  }
  public override existsSync(_path: string): boolean {
    return true;
  }
}

describe('ServeAsset', () => {
  let instance: ServeAsset;
  let scaffolding: RouteTestScaffolding;
  let res: MockResponse;
  let fileApi: FileApiMock;

  const storedNodeEnv = process.env.NODE_ENV;
  beforeEach(() => {
    instance = new ServeAsset(undefined, false);
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
    fileApi = new FileApiMock();
  });
  afterEach(() => {
    process.env.NODE_ENV = storedNodeEnv;
  });

  it('bad filename', async () => {
    scaffolding.url = 'goo.goo.gaa.gaa';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.statusCode).eq(statusCode.notFound);
    expect(res.content).eq('Not found');
  });

  it('index.html', async () => {
    scaffolding.url = '/build/index.html';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.content.startsWith('<!DOCTYPE html>'));
  });

  it('sw.js', async () => {
    instance = new ServeAsset(undefined, false, fileApi);
    scaffolding.url = '/sw.js';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.content).eq('data: build/sw.js');
  });

  it('chunk js file', async () => {
    instance = new ServeAsset(undefined, false, fileApi);
    scaffolding.url = '/chunks/player-home.js';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.content).eq('data: ' + path.resolve('build/chunks/player-home.js'));
  });

  it('chunk js.map file', async () => {
    instance = new ServeAsset(undefined, false, fileApi);
    scaffolding.url = '/chunks/player-home.js.map';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.content).eq('data: ' + path.resolve('build/chunks/player-home.js.map'));
  });

  it('rejects a folder next to assets whose name starts the same', async () => {
    instance = new ServeAsset(undefined, false, fileApi);
    scaffolding.url = '/assets-other/secret.json';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.statusCode).eq(statusCode.notFound);
  });

  it('rejects path traversal in chunks', async () => {
    instance = new ServeAsset(undefined, false, fileApi);
    scaffolding.url = '/chunks/../main.js';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.statusCode).eq(statusCode.notFound);
  });

  // These routes serve files by their full path, which uses backslashes on Windows.
  it('Eternity logo font', async () => {
    instance = new ServeAsset(undefined, false, fileApi);
    scaffolding.url = '/assets/eternity/fonts/ubuntu-latin-700-normal.woff2';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.content).match(/assets[\\/]eternity[\\/]fonts[\\/]ubuntu-latin-700-normal\.woff2$/);
  });

  it('Epic Corporations logo font', async () => {
    instance = new ServeAsset(undefined, false, fileApi);
    scaffolding.url = '/assets/epic/fonts/cinzel-latin-700-normal.woff2';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.content).match(/assets[\\/]epic[\\/]fonts[\\/]cinzel-latin-700-normal\.woff2$/);
  });

  it('rejects woff2 files outside the Eternity fonts folder', async () => {
    instance = new ServeAsset(undefined, false, fileApi);
    scaffolding.url = '/assets/eternity/fonts/../../secret.woff2';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.statusCode).eq(statusCode.notFound);
  });

  it('serves fan expansion rules pages', async () => {
    instance = new ServeAsset(undefined, false, fileApi);
    scaffolding.url = '/assets/rules/giga-turmoil.md';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.content).match(/assets[\\/]rules[\\/]giga-turmoil\.md$/);
  });

  it('rejects markdown files outside the rules folder', async () => {
    instance = new ServeAsset(undefined, false, fileApi);
    scaffolding.url = '/assets/rules/../../README.md';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.statusCode).eq(statusCode.notFound);
  });

  it('missing rules page is not found', async () => {
    scaffolding.url = '/assets/rules/no-such-page.md';
    scaffolding.req.headers['accept-encoding'] = '';
    await scaffolding.get(instance, res);
    expect(res.statusCode).eq(statusCode.notFound);
  });

  it('serves all local assets referenced in index.html', async () => {
    const html = fs.readFileSync('build/index.html', 'utf8');
    const references = [
      ...[...html.matchAll(/<script[^>]* src="([^"]+)"/g)].map((m) => ({url: m[1], contentType: 'text/javascript'})),
      // Google Fonts is an external stylesheet; only same-origin assets are served by ServeAsset.
      ...[...html.matchAll(/<link[^>]* rel="stylesheet"[^>]* href="([^"]+)"/g)]
        .map((m) => ({url: m[1], contentType: 'text/css'}))
        .filter((ref) => ref.url.startsWith('/')),
    ];
    expect(references).to.not.be.empty;
    for (const ref of references) {
      const perRes = new MockResponse();
      const perScaffolding = new RouteTestScaffolding();
      instance = new ServeAsset(undefined, false, fileApi);
      perScaffolding.url = ref.url;
      perScaffolding.req.headers['accept-encoding'] = '';
      await perScaffolding.get(instance, perRes);
      expect(perRes.statusCode, `${ref.url} should return 200`).eq(statusCode.ok);
      expect(perRes.getHeader('Content-Type'), `${ref.url} content type`).eq(ref.contentType);
    }
  });
});
