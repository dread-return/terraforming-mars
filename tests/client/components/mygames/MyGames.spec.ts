import {flushPromises, shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {vi} from 'vitest';
import {globalConfig} from '../getLocalVue';
import MyGames from '@/client/components/mygames/MyGames.vue';
import {MyGameModel, MyGamesModel} from '@/common/models/MyGamesModel';

const GAME: MyGameModel = {
  playerId: 'p1',
  status: 'waiting',
  playerName: 'Ann',
  opponents: ['Bob'],
  waitingFor: ['Bob'],
  generation: 3,
  muted: false,
};

describe('MyGames', () => {
  let requests: Array<{action: unknown}>;

  beforeEach(() => {
    requests = [];
    const model: MyGamesModel = {
      publicKey: 'key',
      subscribed: false,
      games: [GAME, {...GAME, playerId: 'p2', status: 'your-turn'}],
    };
    vi.stubGlobal('fetch', (_url: string, options: {body: string}) => {
      requests.push(JSON.parse(options.body));
      return Promise.resolve({ok: true, status: 200, json: () => Promise.resolve(model)});
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('lists the games waiting for you first', async () => {
    const wrapper = shallowMount(MyGames, {...globalConfig});
    await flushPromises();
    const links = wrapper.findAll('a.my-games-open').map((a) => a.attributes('href'));
    expect(links).deep.eq(['player?id=p2', 'player?id=p1']);
  });

  it('adds a game from a pasted player link', async () => {
    const wrapper = shallowMount(MyGames, {...globalConfig});
    await flushPromises();
    await wrapper.find('input').setValue('Here you go: https://example.com/player?id=pabc123');
    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(requests.at(-1)?.action).deep.eq({type: 'add', playerId: 'pabc123'});
  });

  it('refuses other links', async () => {
    const wrapper = shallowMount(MyGames, {...globalConfig});
    await flushPromises();
    await wrapper.find('input').setValue('https://example.com/game?id=gabc123');
    await wrapper.find('form').trigger('submit');
    expect(wrapper.find('[role=alert]').exists()).is.true;
    expect(requests).has.length(1);
  });
});
