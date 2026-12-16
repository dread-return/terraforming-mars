import {expect} from 'chai';
import {testGame} from '../TestGame';
import {CRISES} from '../../src/common/turmoil/Crises';
import {finishGeneration, formatMessage} from '../TestingUtils';
import {IGame} from '../../src/server/IGame';

/** The log lines written since generation `generation` began. */
function linesOfGeneration(game: IGame, generation: number): Array<string> {
  const log = game.gameLog.map((m) => formatMessage(m));
  const start = log.lastIndexOf(`Generation ${generation}`);
  expect(start, 'generation start').gte(0);
  return log.slice(start);
}

describe('Government recap at the start of a generation', () => {
  it('repeats the ruling party, bonus and policy under the new generation', () => {
    const [game] = testGame(2, {expansions: {turmoil: true}});
    finishGeneration(game);
    const lines = linesOfGeneration(game, 2);
    const party = game.turmoil!.rulingParty.name;
    expect(lines.some((l) => l.includes(party) && l.includes('rule this generation')), lines.join('\n')).is.true;
    expect(lines.some((l) => l.startsWith('Ruling bonus'))).is.true;
    expect(lines.some((l) => l.startsWith('Ruling policy this generation'))).is.true;
  });

  it('lists the crises in play', () => {
    const [game] = testGame(2, {expansions: {turmoil: true}, crises: true});
    const name = CRISES[0].name;
    game.turmoil!.crises!.active.push({name, playerCubes: [], silverCubes: 0});
    finishGeneration(game);
    // With 2 players, the Turmoil phase's one silver cube doesn't resolve it.
    expect(game.turmoil!.crises!.active.map((c) => c.name)).includes(name);
    const lines = linesOfGeneration(game, 2);
    expect(lines.some((l) => l.startsWith(`Crisis in play: ${name}`)), lines.join('\n')).is.true;
  });

  it('logs nothing about turmoil in games without it', () => {
    const [game] = testGame(2);
    finishGeneration(game);
    expect(linesOfGeneration(game, 2).some((l) => l.includes('rule this generation'))).is.false;
  });
});
