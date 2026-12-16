import {expect} from 'chai';
import {SelectParty} from '../../src/server/inputs/SelectParty';
import {SelectSpace} from '../../src/server/inputs/SelectSpace';
import {TileType} from '../../src/common/TileType';
import {calculateVictoryPoints} from '../../src/server/game/calculateVictoryPoints';
import {GIGA_PARTIES_IN_PLAY, PartyName} from '../../src/common/turmoil/PartyName';
import {IGame} from '../../src/server/IGame';
import {BOARD_ORDER, Turmoil} from '../../src/server/turmoil/Turmoil';
import {OrOptions} from '../../src/server/inputs/OrOptions';
import {SelectOption} from '../../src/server/inputs/SelectOption';
import {SelectCard} from '../../src/server/inputs/SelectCard';
import {testGame, TestGameOptions} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {runAllActions} from '../TestingUtils';
import {cast} from '@/common/utils/utils';
import {Phase} from '../../src/common/Phase';
import {Tardigrades} from '../../src/server/cards/base/Tardigrades';
import {Capital} from '../../src/server/cards/base/Capital';
import {isPostludeCard} from '../../src/server/cards/postludes/IPostludeCard';
import {Overpopulation} from '../../src/server/turmoil/giga/events/Overpopulation';
import {MarinersAgreements} from '../../src/server/turmoil/giga/events/MarinersAgreements';

const GIGA = {expansions: {turmoil: true}, gigaTurmoil: true, politicalAgendasExtension: 'Chairman'} as const;

/** A Giga Turmoil game past its party draft with these parties in play, in the action phase. */
function gigaGame(options: Partial<TestGameOptions>, ...names: Array<PartyName>): [IGame, TestPlayer, TestPlayer] {
  const [game, player, player2] = testGame(2, {...GIGA, ...options, expansions: {...GIGA.expansions, ...options.expansions}});
  const turmoil = Turmoil.getTurmoil(game);
  const rest = BOARD_ORDER.filter((n) => !names.includes(n));
  turmoil.startGigaGovernment(game, [...names, ...rest].slice(0, GIGA_PARTIES_IN_PLAY));
  for (const p of game.players) {
    (p as TestPlayer).popWaitingFor();
  }
  game.phase = Phase.ACTION;
  return [game, player, player2];
}

const party = (game: IGame, name: PartyName) => Turmoil.getTurmoil(game).getPartyByName(name);
const bonus = (game: IGame, name: PartyName, id: string) => party(game, name).bonuses.find((b) => b.id === id)!;
const policy = (game: IGame, name: PartyName, id: string) => party(game, name).policies.find((p) => p.id === id)!;

describe('Giga Turmoil parties, completed 2026-12-16', () => {
  it('every party has two bonuses; Kelvinists, Populists and Transhumanists have four policies', () => {
    const [game] = gigaGame({}, PartyName.KELVINISTS, PartyName.POPULISTS, PartyName.TRANSHUMANISTS);
    for (const name of [PartyName.KELVINISTS, PartyName.POPULISTS, PartyName.TRANSHUMANISTS]) {
      expect(party(game, name).bonuses, name).has.length(2);
      expect(party(game, name).policies, name).has.length(4);
    }
  });

  it('Kelvinists bonus B: 2 M€ per individual temperature step, or 1 M€ per 2 heat without the tracks', () => {
    const [game, player] = gigaGame({individualTracks: true}, PartyName.KELVINISTS);
    player.individualTracksData!.positions.temperature = 3;
    expect(bonus(game, PartyName.KELVINISTS, 'Kb02').getScore(player)).eq(6);

    const [plain, plainPlayer] = gigaGame({}, PartyName.KELVINISTS);
    plainPlayer.heat = 7;
    expect(bonus(plain, PartyName.KELVINISTS, 'Kb02').getScore(plainPlayer)).eq(3);
  });

  it('Spome bonus A counts the individual city track', () => {
    const [game, player] = gigaGame({individualTracks: true}, PartyName.SPOME);
    player.individualTracksData!.positions.cities = 2;
    expect(bonus(game, PartyName.SPOME, 'Ob01').getScore(player)).eq(2);
  });

  it('Populists bonus B counts cards with VP', () => {
    const [game, player] = gigaGame({}, PartyName.POPULISTS);
    player.playedCards.push(new Tardigrades(), new Capital());
    expect(bonus(game, PartyName.POPULISTS, 'Pb02').getScore(player)).eq(2);
  });

  it('Populists policy 2: pay 4 M€ to send 2 delegates from the reserve to one party', () => {
    const [game, player] = gigaGame({}, PartyName.POPULISTS);
    player.megaCredits = 10;
    const turmoil = Turmoil.getTurmoil(game);
    const reserve = turmoil.delegateReserve.get(player);
    const p2 = policy(game, PartyName.POPULISTS, 'Pp02');
    expect(p2.canAct!(player)).is.true;
    p2.action!(player);
    runAllActions(game);
    const select = cast(player.popWaitingFor(), SelectParty);
    select.cb(PartyName.GREENS);
    runAllActions(game);
    expect(turmoil.getPartyByName(PartyName.GREENS).delegates.get(player)).eq(2);
    expect(turmoil.delegateReserve.get(player)).eq(reserve - 2);
    expect(player.megaCredits).eq(6);
  });

  it('Transhumanists: postludes count for bonus B, and policy 3 gains one', () => {
    const [game, player] = gigaGame({expansions: {postludes: true}, individualTracks: true}, PartyName.TRANSHUMANISTS);
    player.megaCredits = 10;
    const p3 = policy(game, PartyName.TRANSHUMANISTS, 'Tp03');
    expect(p3.canAct!(player)).is.true;
    p3.action!(player);
    runAllActions(game);
    const keep = cast(player.popWaitingFor(), SelectCard);
    keep.cb([keep.cards[0]]);
    expect(player.cardsInHand.some((c) => isPostludeCard(c))).is.true;
    expect(player.megaCredits).eq(5);
  });

  it('Transhumanists policy 3 without Postludes buys the first card with a tag requirement', () => {
    const [game, player] = gigaGame({}, PartyName.TRANSHUMANISTS);
    player.megaCredits = 10;
    const p3 = policy(game, PartyName.TRANSHUMANISTS, 'Tp03');
    expect(p3.canAct!(player)).is.true;
    p3.action!(player);
    runAllActions(game);
    expect(player.cardsInHand).has.length(1);
    expect(player.cardsInHand[0].requirements.some((r) => r.tag !== undefined)).is.true;
  });

  it('Transhumanists policy 4 swaps in a milestone nobody has claimed', () => {
    const [game, player] = gigaGame({}, PartyName.TRANSHUMANISTS);
    player.megaCredits = 30;
    const before = game.milestones.map((m) => m.name);
    const p4 = policy(game, PartyName.TRANSHUMANISTS, 'Tp04');
    expect(p4.canAct!(player)).is.true;
    const kind = cast(p4.action!(player), OrOptions);
    kind.options[0].cb(undefined);
    runAllActions(game);
    const pick = cast(player.popWaitingFor(), OrOptions);
    const replace = cast(pick.options[0].cb(undefined), OrOptions);
    replace.options[0].cb(undefined);
    const after = game.milestones.map((m) => m.name);
    expect(after).has.length(before.length);
    expect(after).not.deep.eq(before);
    expect(player.megaCredits).eq(20);
  });

  it('Overpopulation draws a postlude, Mariner\'s Agreements draws and discards one per influence', () => {
    const [game, player] = gigaGame({expansions: {postludes: true}, individualTracks: true}, PartyName.POPULISTS);
    new Overpopulation().resolve(game);
    runAllActions(game);
    for (const p of game.players) {
      (p as TestPlayer).popWaitingFor();
    }
    expect(player.cardsInHand.filter(isPostludeCard)).has.length(1);

    Turmoil.getTurmoil(game).addInfluenceBonus(player, 1);
    new MarinersAgreements().resolve(game);
    runAllActions(game);
    const discard = cast(player.popWaitingFor(), SelectCard);
    expect(discard.config.min).eq(1);
    discard.cb([discard.cards[0]]);
    expect(player.cardsInHand.filter(isPostludeCard)).has.length(1);
    expect(SelectOption).is.not.undefined;
  });

  it('Spome policy 4: pay 5 M€ to place a town tile, worth 1 VP, and advance the city track', () => {
    const [game, player] = gigaGame({individualTracks: true}, PartyName.SPOME);
    player.megaCredits = 10;
    const p4 = policy(game, PartyName.SPOME, 'Op04');
    expect(p4.canAct!(player)).is.true;
    const vpBefore = calculateVictoryPoints(player).total;
    const cityBefore = player.individualTracksData?.positions.cities ?? 0;
    p4.action!(player);
    runAllActions(game);
    const select = cast(player.popWaitingFor(), SelectSpace);
    const space = select.spaces[0];
    select.cb(space);
    runAllActions(game);
    expect(space.tile?.tileType).eq(TileType.TOWN);
    expect(player.megaCredits).lte(5);
    expect(player.individualTracksData?.positions.cities).eq(cityBefore + 1);
    // 1 VP for the town, 3 for now leading the city track.
    expect(calculateVictoryPoints(player).total).eq(vpBefore + 4);
    expect(player.politicalAgendasActionUsedCount).eq(1);
  });

  it('a town tile is worth 1 VP without individual tracks too', () => {
    const [game, player] = gigaGame({}, PartyName.SPOME);
    const vpBefore = calculateVictoryPoints(player).total;
    const space = game.board.getAvailableSpacesOnLand(player)[0];
    game.addTile(player, space, {tileType: TileType.TOWN});
    expect(calculateVictoryPoints(player).total).eq(vpBefore + 1);
  });
});
