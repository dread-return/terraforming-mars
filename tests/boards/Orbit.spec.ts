import {expect} from 'chai';
import {BoardName} from '@/common/boards/BoardName';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '@/server/IGame';
import {cast} from '@/common/utils/utils';
import {Orbit} from '@/server/boards/Orbit';
import {SelectCard} from '@/server/inputs/SelectCard';
import {SelectResource} from '@/server/inputs/SelectResource';
import {runAllActions} from '../TestingUtils';
import {Game} from '@/server/Game';
import {Algae} from '@/server/cards/base/Algae';
import {Lichen} from '@/server/cards/base/Lichen';

describe('Orbit', () => {
  let game: IGame;
  let player: TestPlayer;
  let player2: TestPlayer;

  beforeEach(() => {
    [game, player, player2] = testGame(2, {boardName: BoardName.LEGACY_GANYMEDE});
  });

  it('is not on other boards', () => {
    const [tharsis, p] = testGame(2);
    expect(Orbit.planets(tharsis)).is.empty;
    expect(Orbit.visitAction(p)).is.undefined;
  });

  it('offers the planets the player can afford', () => {
    expect(Orbit.visitAction(player)).is.undefined;
    player.titanium = 1;
    const action = Orbit.visitAction(player);
    expect(action?.options).has.length(2); // Mars (titanium) and Titan (any resource)
  });

  it('trades on Mars, once per player and planet per generation', () => {
    player.titanium = 2;
    Orbit.visit(player, 'mars');
    expect(player.titanium).eq(1);
    expect(player.plants).eq(3);
    expect(Orbit.visitAction(player)).is.undefined;
    player2.titanium = 1;
    player2.heat = 1;
    const options = Orbit.visitAction(player2)?.options ?? [];
    expect(options).has.length(1); // only Titan; Mars is taken
    Orbit.onNewGeneration(game);
    expect(Orbit.visitAction(player)).is.not.undefined;
  });

  it('discards 2 cards on Venus for a TR', () => {
    player.cardsInHand.push(new Algae(), new Lichen());
    const tr = player.terraformRating;
    const select = cast(Orbit.visit(player, 'venus'), SelectCard);
    select.cb([...player.cardsInHand]);
    expect(player.cardsInHand).is.empty;
    expect(player.terraformRating).eq(tr + 1);
  });

  it('turns a resource into heat production on Titan', () => {
    player.steel = 1;
    const select = cast(Orbit.visit(player, 'titan'), SelectResource);
    expect(select.include).deep.eq(['steel']);
    select.cb('steel');
    expect(player.steel).eq(0);
    expect(player.production.heat).eq(1);
  });

  it('pays for Ceres', () => {
    player.megaCredits = 5;
    Orbit.visit(player, 'ceres');
    runAllActions(game);
    expect(player.megaCredits).eq(0);
    expect(player.titanium).eq(2);
  });

  it('is saved with the game and shown in the model', () => {
    player.plants = 2;
    Orbit.visit(player, 'earth');
    expect(player.megaCredits).eq(7);
    const restored = Game.deserialize(game.serialize());
    expect(restored.orbitVisits.earth).eq(player.id);
    expect(Orbit.model(game)?.planets.find((p) => p.planet === 'earth')?.visitedBy).eq(player.color);
  });
});
