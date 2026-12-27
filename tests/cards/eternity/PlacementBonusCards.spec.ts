import {expect} from 'chai';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {TileType} from '@/common/TileType';
import {Resource} from '@/common/Resource';
import {Payment} from '@/common/inputs/Payment';
import {Phase} from '@/common/Phase';
import {PartyName} from '@/common/turmoil/PartyName';
import {cast} from '@/common/utils/utils';
import {ICard} from '@/server/cards/ICard';
import {IGame} from '@/server/IGame';
import {MartianPlantFertilizer} from '@/server/cards/eternity/MartianPlantFertilizer';
import {MiningConversionTechnology} from '@/server/cards/eternity/MiningConversionTechnology';
import {ArcticAlgae} from '@/server/cards/base/ArcticAlgae';
import {Herbivores} from '@/server/cards/base/Herbivores';
import {ImmigrantCity} from '@/server/cards/base/ImmigrantCity';
import {RoverConstruction} from '@/server/cards/base/RoverConstruction';
import {TharsisRepublic} from '@/server/cards/corporation/TharsisRepublic';
import {Arboralists} from '@/server/cards/epic/Arboralists';
import {EbonyProject} from '@/server/cards/frenchopen/EbonyProject';
import {GeologicalExpedition} from '@/server/cards/pathfinders/GeologicalExpedition';
import {Steelaris} from '@/server/cards/pathfinders/Steelaris';
import {NeptunianPowerConsultants} from '@/server/cards/promo/NeptunianPowerConsultants';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectResource} from '@/server/inputs/SelectResource';
import {Tardigrades} from '@/server/cards/base/Tardigrades';
import {MoonExpansion} from '@/server/moon/MoonExpansion';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions, setRulingParty} from '../../TestingUtils';

describe('Eternity cards that react to placement bonuses', () => {
  let game: IGame;
  let player: TestPlayer;
  let other: TestPlayer;
  let technology: MiningConversionTechnology;

  beforeEach(() => {
    [game, player, other] = testGame(2, {expansions: {eternity: true, moon: true, turmoil: true}});
    technology = new MiningConversionTechnology();
    player.playedCards.push(technology);
    game.phase = Phase.ACTION;
  });

  /** Places a tile on an area with no bonus and no neighbors. */
  function placeOnEmpty(tileType: TileType, placer = player) {
    const spaces = tileType === TileType.OCEAN ? game.board.getAvailableSpacesForOcean(placer) : game.board.getAvailableSpacesOnLand(placer);
    const space = spaces.find((s) => game.board.getAdjacentSpaces(s).every((a) => a.tile === undefined))!;
    space.bonus = [];
    if (tileType === TileType.GREENERY) {
      game.addGreenery(placer, space);
    } else {
      game.addTile(placer, space, {tileType});
    }
    runAllActions(game);
  }

  function placeOn(bonus: Array<SpaceBonus>, placer = player) {
    const space = game.board.getAvailableSpacesOnLand(placer)
      .find((s) => game.board.getAdjacentSpaces(s).every((a) => a.tile === undefined))!;
    space.bonus = bonus;
    game.addTile(placer, space, {tileType: TileType.GREENERY});
    runAllActions(game);
    return space;
  }

  for (const run of [
    {title: 'no bonus', bonus: [], expected: 0},
    {title: 'steel', bonus: [SpaceBonus.STEEL], expected: 1},
    {title: 'two titanium count once', bonus: [SpaceBonus.TITANIUM, SpaceBonus.TITANIUM], expected: 1},
    {title: 'different resources count once', bonus: [SpaceBonus.PLANT, SpaceBonus.STEEL], expected: 1},
    {title: 'a resource and a card', bonus: [SpaceBonus.HEAT, SpaceBonus.DRAW_CARD], expected: 1},
    {title: 'a standard resource of choice counts once', bonus: [SpaceBonus.STANDARD_RESOURCE], expected: 1},
    {title: 'only a card', bonus: [SpaceBonus.DRAW_CARD], expected: 0},
    {title: 'only production', bonus: [SpaceBonus.ENERGY_PRODUCTION], expected: 0},
    {title: 'a microbe with nowhere to go', bonus: [SpaceBonus.MICROBE], expected: 0},
  ]) {
    it('Mining Conversion Technology: ' + run.title, () => {
      placeOn(run.bonus);
      expect(technology.resourceCount).eq(run.expected);
    });
  }

  it('Mining Conversion Technology: a microbe on a card', () => {
    player.playedCards.push(new Tardigrades());
    placeOn([SpaceBonus.MICROBE]);
    expect(technology.resourceCount).eq(1);
  });

  it('Mining Conversion Technology: other players\' tiles do not count', () => {
    placeOn([SpaceBonus.STEEL], other);
    expect(technology.resourceCount).eq(0);
  });

  it('Mining Conversion Technology: M€ from an adjacent ocean counts', () => {
    const ocean = game.board.getAvailableSpacesForOcean(player)[0];
    game.simpleAddTile(player, ocean, {tileType: TileType.OCEAN});
    const space = game.board.getAdjacentSpaces(ocean).find((s) => s.tile === undefined)!;
    space.bonus = [];
    game.addTile(player, space, {tileType: TileType.OCEAN});
    expect(technology.resourceCount).eq(1);
  });

  it('Mining Conversion Technology: tiles on the Moon', () => {
    const space = MoonExpansion.moonData(game).moon.getAvailableSpacesOnLand(player)[0];
    space.bonus = [SpaceBonus.STEEL, SpaceBonus.STEEL];
    MoonExpansion.addTile(player, space.id, {tileType: TileType.MOON_ROAD});
    expect(technology.resourceCount).eq(1);
  });

  for (const run of [
    {party: PartyName.MARS, policy: 'mp01', tile: TileType.CITY},
    {party: PartyName.GREENS, policy: 'gp01', tile: TileType.GREENERY},
    {party: PartyName.GREENS, policy: 'gp02', tile: TileType.CITY},
    {party: PartyName.KELVINISTS, policy: 'kp04', tile: TileType.CITY},
  ] as const) {
    it('Mining Conversion Technology: party policy ' + run.policy + ' on an area with no bonus', () => {
      setRulingParty(game, run.party, run.policy);
      placeOnEmpty(run.tile);
      expect(technology.resourceCount).eq(1);
      placeOnEmpty(run.tile);
      expect(technology.resourceCount).eq(2);
    });
  }

  const effects: ReadonlyArray<{card: () => ICard, tile: TileType, expected: number}> = [
    {card: () => new GeologicalExpedition(), tile: TileType.CITY, expected: 1},
    {card: () => new ArcticAlgae(), tile: TileType.OCEAN, expected: 1},
    {card: () => new Herbivores(), tile: TileType.GREENERY, expected: 1},
    {card: () => new RoverConstruction(), tile: TileType.CITY, expected: 1},
    {card: () => new TharsisRepublic(), tile: TileType.CITY, expected: 1},
    {card: () => new Arboralists(), tile: TileType.CITY, expected: 1},
    {card: () => new Steelaris(), tile: TileType.CITY, expected: 1},
    {card: () => new ImmigrantCity(), tile: TileType.CITY, expected: 0}, // Only production
    {card: () => new GeologicalExpedition(), tile: TileType.OCEAN, expected: 1},
    {card: () => new RoverConstruction(), tile: TileType.OCEAN, expected: 0}, // Not a city
  ];
  for (const run of effects) {
    it('Mining Conversion Technology: ' + run.card().name + ' when placing ' + TileType[run.tile], () => {
      player.playedCards.push(run.card());
      placeOnEmpty(run.tile);
      expect(technology.resourceCount).eq(run.expected);
    });
  }

  it('Mining Conversion Technology: several effects on one tile count once', () => {
    setRulingParty(game, PartyName.MARS, 'mp01');
    player.playedCards.push(new GeologicalExpedition(), new TharsisRepublic(), new RoverConstruction());
    placeOnEmpty(TileType.CITY);
    expect(technology.resourceCount).eq(1);
  });

  it('Mining Conversion Technology: effects on other players\' tiles do not count', () => {
    player.playedCards.push(new ArcticAlgae());
    placeOnEmpty(TileType.OCEAN, other);
    expect(player.plants).eq(2);
    expect(technology.resourceCount).eq(0);
  });

  it('Mining Conversion Technology: World Government tiles do not count', () => {
    player.playedCards.push(new ArcticAlgae());
    game.phase = Phase.SOLAR;
    placeOnEmpty(TileType.OCEAN);
    expect(player.plants).eq(2);
    expect(technology.resourceCount).eq(0);
  });

  it('Mining Conversion Technology: resources gained some other time do not count', () => {
    placeOnEmpty(TileType.CITY);
    player.stock.add(Resource.STEEL, 3);
    expect(technology.resourceCount).eq(0);
  });

  it('Mining Conversion Technology: an effect that asks which resource to gain', () => {
    player.playedCards.push(new EbonyProject());
    placeOnEmpty(TileType.GREENERY);
    cast(player.popWaitingFor(), SelectResource);
    expect(technology.resourceCount).eq(1);
  });

  it('Mining Conversion Technology: an effect that may be turned down', () => {
    player.playedCards.push(new NeptunianPowerConsultants());
    player.megaCredits = 5;
    placeOnEmpty(TileType.OCEAN);
    const orOptions = cast(player.popWaitingFor(), OrOptions);
    expect(technology.resourceCount).eq(0);
    orOptions.options[1].cb();
    expect(technology.resourceCount).eq(0);
    orOptions.options[0].cb(Payment.of({megacredits: 5}));
    expect(technology.resourceCount).eq(1);
  });

  for (const run of [
    {title: 'one plant', bonus: [SpaceBonus.PLANT], expected: 2},
    {title: 'two plants', bonus: [SpaceBonus.PLANT, SpaceBonus.PLANT], expected: 3},
    {title: 'steel', bonus: [SpaceBonus.STEEL], expected: 0},
  ]) {
    it('Martian Plant Fertilizer: ' + run.title, () => {
      player.playedCards.push(new MartianPlantFertilizer());
      placeOn(run.bonus);
      expect(player.plants).eq(run.expected);
    });
  }
});
