import {expect} from 'chai';
import {testGame} from '../TestGame';
import {Luna} from '../../src/server/colonies/Luna';
import {Pluto} from '../../src/server/colonies/Pluto';
import {Io} from '../../src/server/colonies/Io';
import {Ceres} from '../../src/server/colonies/Ceres';
import {buildValue, colonyBonusValue, tradeValue} from '../../src/server/bots/ColonyValue';
import {HeuristicBot, titleOf} from '../../src/server/bots/HeuristicBot';
import {SeededRandom} from '../../src/common/utils/Random';
import {AndOptions} from '../../src/server/inputs/AndOptions';
import {OrOptions} from '../../src/server/inputs/OrOptions';
import {SelectColony} from '../../src/server/inputs/SelectColony';
import {playerValue} from '../../src/server/bots/StateValue';

describe('Bots and colonies', () => {
  it('trading is worth more higher up the track', () => {
    const luna = new Luna();
    luna.trackPosition = 1;
    const low = tradeValue(luna);
    luna.trackPosition = 5;
    expect(tradeValue(luna)).gt(low);
  });

  it('a colony built early is worth more than one built late', () => {
    const [/* game */, player] = testGame(2, {expansions: {colonies: true}});
    const luna = new Luna();
    expect(buildValue(luna, player, 10, 0.7)).gt(buildValue(luna, player, 2, 0.7));
    expect(colonyBonusValue(luna)).gt(0);
  });

  it('owning a colony is worth something for the generations left', () => {
    const [game, player] = testGame(2, {expansions: {colonies: true}});
    const ceres = new Ceres();
    game.colonies = [ceres];
    const before = playerValue(game, player);
    ceres.colonies.push(player.id);
    expect(playerValue(game, player)).gt(before);
  });

  it('pays a trade with energy rather than M€, and trades with the colony worth most', () => {
    const [game, player] = testGame(2, {expansions: {colonies: true}});
    const luna = new Luna();
    const io = new Io();
    luna.trackPosition = 5;
    io.trackPosition = 1;
    game.colonies = [io, luna];
    player.energy = 3;
    player.titanium = 3;
    player.megaCredits = 30;
    const trade = player.colonies.coloniesTradeAction() as AndOptions;
    expect(trade).instanceOf(AndOptions);
    const pay = trade.options[0] as OrOptions;
    const bot = new HeuristicBot(new SeededRandom(0.5), 50);
    // Asked inside another action, so no trials: the bot's own rule.
    const response = bot.decide(trade, player, 0) as unknown as {type: 'and', responses: [{index: number}, {colonyName: string}]};
    expect(titleOf(pay.options[response.responses[0].index])).contains('energy');
    expect(response.responses[1].colonyName).eq(luna.name);
  });

  it('builds a colony where it pays most', () => {
    const [game, player] = testGame(2, {expansions: {colonies: true}});
    const luna = new Luna();
    const pluto = new Pluto();
    game.colonies = [pluto, luna];
    const bot = new HeuristicBot(new SeededRandom(0.5), 50);
    const input = new SelectColony('Select where to build a colony', 'Build', [pluto, luna]);
    const response = bot.decide(input, player, 0) as {colonyName: string};
    const best = [pluto, luna].sort((a, b) => buildValue(b, player, 10, 0.7) - buildValue(a, player, 10, 0.7))[0];
    expect(response.colonyName).eq(best.name);
  });
});
