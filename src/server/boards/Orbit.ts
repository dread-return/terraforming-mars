import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {OrOptions} from '../inputs/OrOptions';
import {SelectOption} from '../inputs/SelectOption';
import {SelectCard} from '../inputs/SelectCard';
import {SelectResource} from '../inputs/SelectResource';
import {PlayerInput} from '../PlayerInput';
import {Resource, ALL_RESOURCES} from '../../common/Resource';
import {ORBIT_PLANETS, ORBIT_PLANET_NAMES, ORBIT_TRADES, OrbitModel, OrbitPlanet} from '../../common/boards/orbit';
import {message} from '../logs/MessageBuilder';
import {SelectPaymentDeferred} from '../deferredActions/SelectPaymentDeferred';

/**
 * Orbit (Legacy of Mars): planet visits. See src/common/boards/orbit.ts for the rules and trades.
 * The visits of the current generation are kept in game.orbitVisits and cleared each generation.
 */
export class Orbit {
  public static planets(game: IGame): ReadonlyArray<OrbitPlanet> {
    return ORBIT_PLANETS[game.gameOptions.boardName] ?? [];
  }

  public static hasVisited(player: IPlayer): boolean {
    return Object.values(player.game.orbitVisits).includes(player.id);
  }

  public static canTrade(player: IPlayer, planet: OrbitPlanet): boolean {
    switch (planet) {
    case 'venus':
      return player.cardsInHand.length >= 2;
    case 'earth':
      return player.plants >= 2;
    case 'mars':
      return player.titanium >= 1;
    case 'ceres':
      return player.canAfford(5);
    case 'io':
      return player.steel >= 2;
    case 'titan':
      return ALL_RESOURCES.some((resource) => player.stock.get(resource) >= 1);
    }
  }

  /** The "Visit a planet" action, or undefined when the player can't visit one now. */
  public static visitAction(player: IPlayer): OrOptions | undefined {
    const game = player.game;
    const planets = Orbit.planets(game);
    if (planets.length === 0 || Orbit.hasVisited(player)) {
      return undefined;
    }
    const options = planets
      .filter((planet) => game.orbitVisits[planet] === undefined && Orbit.canTrade(player, planet))
      .map((planet) => new SelectOption(
        message('${0}: ${1}', (b) => b.string(ORBIT_PLANET_NAMES[planet]).string(ORBIT_TRADES[planet])),
        'Visit')
        .andThen(() => Orbit.visit(player, planet)));
    if (options.length === 0) {
      return undefined;
    }
    return new OrOptions(...options).setTitle('Visit a planet in orbit');
  }

  public static visit(player: IPlayer, planet: OrbitPlanet): PlayerInput | undefined {
    const game = player.game;
    game.orbitVisits[planet] = player.id;
    game.log('${0} visited ${1}', (b) => b.player(player).string(ORBIT_PLANET_NAMES[planet]));
    switch (planet) {
    case 'venus':
      return new SelectCard('Select 2 cards to discard', 'Discard', player.cardsInHand, {min: 2, max: 2})
        .andThen((cards) => {
          for (const card of cards) {
            player.discardCardFromHand(card, {log: true});
          }
          player.increaseTerraformRating(1, {log: true});
          return undefined;
        });
    case 'earth':
      player.stock.deduct(Resource.PLANTS, 2, {log: true});
      player.stock.add(Resource.MEGACREDITS, 7, {log: true});
      return undefined;
    case 'mars':
      player.stock.deduct(Resource.TITANIUM, 1, {log: true});
      player.stock.add(Resource.PLANTS, 3, {log: true});
      return undefined;
    case 'ceres':
      game.defer(new SelectPaymentDeferred(player, 5, {title: 'Select how to pay for visiting Ceres'}))
        .andThen(() => player.stock.add(Resource.TITANIUM, 2, {log: true}));
      return undefined;
    case 'io':
      player.stock.deduct(Resource.STEEL, 2, {log: true});
      player.stock.add(Resource.HEAT, 7, {log: true});
      return undefined;
    case 'titan': {
      const available = ALL_RESOURCES.filter((resource) => player.stock.get(resource) >= 1);
      return new SelectResource('Select a resource to spend', available)
        .andThen((resource) => {
          player.stock.deduct(resource, 1, {log: true});
          player.production.add(Resource.HEAT, 1, {log: true});
          return undefined;
        });
    }
    }
  }

  public static onNewGeneration(game: IGame): void {
    game.orbitVisits = {};
  }

  public static model(game: IGame): OrbitModel | undefined {
    const planets = Orbit.planets(game);
    if (planets.length === 0) {
      return undefined;
    }
    return {
      planets: planets.map((planet) => {
        const visitor = game.orbitVisits[planet];
        const color = visitor === undefined ? undefined : game.players.find((p) => p.id === visitor)?.color;
        return color === undefined ? {planet} : {planet, visitedBy: color};
      }),
    };
  }
}
