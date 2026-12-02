import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {OrOptions} from '../inputs/OrOptions';
import {SelectOption} from '../inputs/SelectOption';
import {SelectCard} from '../inputs/SelectCard';
import {SelectResource} from '../inputs/SelectResource';
import {PlayerInput} from '../PlayerInput';
import {Resource, ALL_RESOURCES} from '../../common/Resource';
import {ORBIT_PLANETS, ORBIT_PLANET_NAMES, ORBIT_TRACK_STEPS, ORBIT_TRADES, OrbitModel, OrbitPlanet} from '../../common/boards/orbit';
import {SelectAmount} from '../inputs/SelectAmount';
import {Radiation} from './Radiation';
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

  /** How many steps a ship travels before it reaches the planets (0 when the board has no track). */
  public static trackSteps(game: IGame): number {
    return ORBIT_TRACK_STEPS[game.gameOptions.boardName] ?? 0;
  }

  public static position(player: IPlayer): number {
    return player.game.orbitPositions[player.id] ?? 0;
  }

  public static hasArrived(player: IPlayer): boolean {
    return Orbit.position(player) >= Orbit.trackSteps(player.game);
  }

  /** Moves the player's ship 1 step along the orbit track, if it isn't at the planets yet. */
  public static advance(player: IPlayer): void {
    const game = player.game;
    if (Orbit.planets(game).length === 0 || Orbit.hasArrived(player)) {
      return;
    }
    game.orbitPositions[player.id] = Orbit.position(player) + 1;
    game.log('${0} moved their ship towards the planets in orbit (${1}/${2})',
      (b) => b.player(player).number(Orbit.position(player)).number(Orbit.trackSteps(game)));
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
      return Orbit.standardResources(player, 1).length > 0;
    case 'triton':
      return player.titanium >= 1;
    case 'ganymede':
      return player.canAfford(3);
    case 'proxima':
      return Orbit.standardResources(player, 6).length > 0;
    case 'eridani':
      return Orbit.standardResources(player, 2).length > 0;
    case 'tauceti':
      return player.titanium >= 2 && !Radiation.isMaxed(player.game);
    case 'medea':
      return player.canAfford(6) || player.cardsInHand.length >= 2;
    }
  }

  /** The standard resources (not M€) the player has at least `amount` of. */
  private static standardResources(player: IPlayer, amount: number): Array<Resource> {
    return ALL_RESOURCES.filter((resource) => resource !== Resource.MEGACREDITS && player.stock.get(resource) >= amount);
  }

  /**
   * The orbit action: move the ship along the orbit track while it hasn't arrived, then visit a
   * planet. Undefined when there is nothing the player can do in orbit now.
   */
  public static visitAction(player: IPlayer): OrOptions | undefined {
    const game = player.game;
    const planets = Orbit.planets(game);
    if (planets.length === 0) {
      return undefined;
    }
    if (!Orbit.hasArrived(player)) {
      return new OrOptions(
        new SelectOption(
          message('Move your ship 1 step towards the planets in orbit (${0}/${1})',
            (b) => b.number(Orbit.position(player) + 1).number(Orbit.trackSteps(game))),
          'Move')
          .andThen(() => {
            Orbit.advance(player);
            return undefined;
          }),
      ).setTitle('Orbit');
    }
    if (Orbit.hasVisited(player)) {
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
    case 'titan':
      return new SelectResource('Select a resource to spend', Orbit.standardResources(player, 1))
        .andThen((resource) => {
          player.stock.deduct(resource, 1, {log: true});
          player.production.add(Resource.HEAT, 1, {log: true});
          return undefined;
        });
    case 'triton':
      return new SelectAmount('Select how many titanium to spend', 'Spend', 1, player.titanium, true)
        .andThen((amount) => {
          player.stock.deduct(Resource.TITANIUM, amount, {log: true});
          player.stock.add(Resource.MEGACREDITS, 3 * amount, {log: true});
          return undefined;
        });
    case 'ganymede':
      game.defer(new SelectPaymentDeferred(player, 3, {title: 'Select how to pay for visiting Ganymede'}))
        .andThen(() => player.production.add(Resource.ENERGY, 1, {log: true}));
      return undefined;
    case 'proxima':
      return new SelectResource('Select a resource to spend 6 of', Orbit.standardResources(player, 6))
        .andThen((resource) => {
          player.stock.deduct(resource, 6, {log: true});
          player.increaseTerraformRating(1, {log: true});
          return undefined;
        });
    case 'eridani':
      return new SelectResource('Select a resource to spend 2 of', Orbit.standardResources(player, 2))
        .andThen((spent) => {
          player.stock.deduct(spent, 2, {log: true});
          const others = ALL_RESOURCES.filter((resource) => resource !== Resource.MEGACREDITS && resource !== spent);
          return new SelectResource('Select a resource to gain 2 of', others)
            .andThen((gained) => {
              player.stock.add(gained, 2, {log: true});
              return undefined;
            });
        });
    case 'tauceti':
      player.stock.deduct(Resource.TITANIUM, 2, {log: true});
      Radiation.increase(player, 1);
      return undefined;
    case 'medea': {
      // Printed: a worker or 6 M€. Workers aren't in this fork, so discarding 2 cards stands in.
      const gain = () => player.stock.add(Resource.MEGACREDITS, 8, {log: true});
      const options: Array<SelectOption> = [];
      if (player.canAfford(6)) {
        options.push(new SelectOption('Spend 6 M€').andThen(() => {
          game.defer(new SelectPaymentDeferred(player, 6, {title: 'Select how to pay for visiting Medea'})).andThen(gain);
          return undefined;
        }));
      }
      if (player.cardsInHand.length >= 2) {
        options.push(new SelectOption('Discard 2 cards').andThen(() => {
          return new SelectCard('Select 2 cards to discard', 'Discard', player.cardsInHand, {min: 2, max: 2})
            .andThen((cards) => {
              for (const card of cards) {
                player.discardCardFromHand(card, {log: true});
              }
              gain();
              return undefined;
            });
        }));
      }
      return new OrOptions(...options).setTitle('Visit Medea');
    }
    }
  }

  public static onNewGeneration(game: IGame): void {
    // Ships stay where they are; only the visits reset.
    game.orbitVisits = {};
  }

  public static model(game: IGame): OrbitModel | undefined {
    const planets = Orbit.planets(game);
    if (planets.length === 0) {
      return undefined;
    }
    const model: OrbitModel = {
      planets: planets.map((planet) => {
        const visitor = game.orbitVisits[planet];
        const color = visitor === undefined ? undefined : game.players.find((p) => p.id === visitor)?.color;
        return color === undefined ? {planet} : {planet, visitedBy: color};
      }),
    };
    const steps = Orbit.trackSteps(game);
    if (steps > 0) {
      model.trackSteps = steps;
      model.ships = game.players.map((player) => ({color: player.color, position: Orbit.position(player)}));
    }
    return model;
  }
}
