import {expect} from 'chai';
import {CardName} from '../../src/common/cards/CardName';
import {SpaceBonus} from '../../src/common/boards/SpaceBonus';
import {TileType} from '../../src/common/TileType';
import {GameCards} from '../../src/server/GameCards';
import {DEFAULT_GAME_OPTIONS} from '../../src/server/game/GameOptions';
import {newCard} from '../../src/server/createCard';
import {testGame, TestGameOptions} from '../TestGame';
import {CapitalAres} from '../../src/server/cards/ares/CapitalAres';
import {GreatDamAres} from '../../src/server/cards/ares/GreatDamAres';
import {MiningRightsAres} from '../../src/server/cards/ares/MiningRightsAres';
import {runAllActions} from '../TestingUtils';

// Fork (Leo, 2026-12-01): every official card with an Ares version uses that version in every game,
// only the Pathfinders Research Grant and Valuable Gases are kept, and Pathfinders' Power Plant is
// renamed Cogeneration Plant.
describe('AresVersionsEverywhere', () => {
  const BASES = [
    CardName.CAPITAL, CardName.COMMERCIAL_DISTRICT, CardName.DEIMOS_DOWN, CardName.ECOLOGICAL_ZONE,
    CardName.GREAT_DAM, CardName.INDUSTRIAL_CENTER, CardName.LAVA_FLOWS, CardName.MAGNETIC_FIELD_GENERATORS,
    CardName.MINING_AREA, CardName.MINING_RIGHTS, CardName.MOHOLE_AREA, CardName.NATURAL_PRESERVE,
    CardName.NUCLEAR_ZONE, CardName.RESTRICTED_AREA,
  ];

  function projectNames(options: Partial<TestGameOptions>): Array<CardName> {
    return new GameCards({...DEFAULT_GAME_OPTIONS, ...options, expansions: {...DEFAULT_GAME_OPTIONS.expansions, ...options.expansions}}).getProjectCards().map((c) => c.name);
  }

  for (const options of [{}, {expansions: {ares: true}}, {expansions: {promo: true}}, {expansions: {ares: true, promo: true}}]) {
    it(`one version of each card, under the base name: ${JSON.stringify(options)}`, () => {
      const names = projectNames({...options, expansions: {...options.expansions, corpera: true}});
      for (const base of BASES) {
        expect(names.filter((n) => n === base || n.startsWith(base + ':'))).deep.eq([base]);
      }
    });
  }

  it('the base cards are the Ares versions', () => {
    expect(newCard(CardName.CAPITAL)).instanceOf(CapitalAres);
    expect(newCard(CardName.GREAT_DAM)).instanceOf(GreatDamAres);
    expect(newCard(CardName.MINING_RIGHTS)).instanceOf(MiningRightsAres);
    expect(newCard(CardName.NUCLEAR_ZONE).cost).eq(11);
    expect(newCard(CardName.ECOLOGICAL_ZONE).cost).eq(11);
  });

  it('adjacency bonuses count without Ares', () => {
    const [game, player, player2] = testGame(2);
    const space = game.board.getAvailableSpacesOnLand(player)[10];
    game.addTile(player, space, {tileType: TileType.CAPITAL, card: CardName.CAPITAL});
    space.adjacency = {bonus: [SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS]};
    const next = game.board.getAdjacentSpaces(space).find((s) => s.tile === undefined && s.spaceType === 'land')!;
    next.bonus = [];
    player.megaCredits = 0;
    player2.megaCredits = 0;
    game.addGreenery(player2, next);
    runAllActions(game);
    expect(player2.megaCredits).eq(2); // the adjacency bonus
    expect(player.megaCredits).eq(1); // the tile owner's 1 M€
  });

  it('Nuclear Zone charges its 2 M€ adjacency cost without Ares', () => {
    const [game, player, player2] = testGame(2);
    const space = game.board.getAvailableSpacesOnLand(player)[10];
    game.addTile(player, space, {tileType: TileType.NUCLEAR_ZONE, card: CardName.NUCLEAR_ZONE});
    space.adjacency = {bonus: [], cost: 2};
    const next = game.board.getAdjacentSpaces(space).find((s) => s.tile === undefined && s.spaceType === 'land')!;
    player2.megaCredits = 1;
    expect(game.board.getAvailableSpacesOnLand(player2)).does.not.include(next);
    player2.megaCredits = 5;
    expect(game.board.getAvailableSpacesOnLand(player2)).includes(next);
  });

  it('only the Pathfinders Research Grant and Valuable Gases are dealt', () => {
    const preludes = (options: Partial<TestGameOptions>) =>
      new GameCards({...DEFAULT_GAME_OPTIONS, ...options, expansions: {...DEFAULT_GAME_OPTIONS.expansions, prelude: true, venus: true, ...options.expansions}}).getPreludeCards().map((c) => c.name);
    for (const options of [{expansions: {community: true}}, {expansions: {pathfinders: true}}, {expansions: {community: true, pathfinders: true}}]) {
      const names = preludes(options);
      expect(names.filter((n) => n.startsWith('Research Grant')), JSON.stringify(options)).deep.eq([CardName.RESEARCH_GRANT_PATHFINDERS]);
      expect(names.filter((n) => n.startsWith('Valuable Gases')), JSON.stringify(options)).deep.eq([CardName.VALUABLE_GASES_PATHFINDERS]);
    }
  });

  it('Pathfinders\' Power Plant is Cogeneration Plant, and old saves load it', () => {
    expect(CardName.POWER_PLANT_PATHFINDERS).eq('Cogeneration Plant');
    expect(newCard('Power Plant:Pathfinders' as CardName).name).eq(CardName.POWER_PLANT_PATHFINDERS);
  });
});
