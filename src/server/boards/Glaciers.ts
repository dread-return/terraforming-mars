import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {Space} from './Space';
import {TileType} from '../../common/TileType';
import {SpaceType} from '../../common/boards/SpaceType';
import {Resource} from '../../common/Resource';
import {SelectSpace} from '../inputs/SelectSpace';
import {SimpleDeferredAction} from '../deferredActions/DeferredAction';
import {Priority} from '../deferredActions/Priority';
import {temperatureAfterSteps} from '../../common/boards/temperatureTrack';
import {OrOptions} from '../inputs/OrOptions';
import {SelectOption} from '../inputs/SelectOption';
import {message} from '../logs/MessageBuilder';
import {Phase} from '../../common/Phase';

/** Glaciers on every map (Epic variant): oceans freeze below 0 °C, and raises above 0 °C melt them. */
const EPIC_FREEZING_POINT = 0;

/**
 * Glaciers, from The Legacy of Mars (rulebook p.3).
 *
 * On a board with glaciers, an ocean placed while the temperature is below the melting point (0 °C)
 * goes on its glacier side. A glacier counts as an ocean in every way.
 *
 * Raising the temperature melts glaciers: the player who raised it flips a glacier of their choice to
 * its water side, gains 1 plant (no placement bonus), and each tile next to the glacier gives its owner
 * 1 plant. A melt is not an ocean placement: cards and corporations that react to one (Arctic Algae,
 * Lakefront Resorts…) don't trigger on it (Leo, 2026-12-10, reversing his 2026-12-02 ruling, so a glacier
 * no longer triggers them twice). As in the rulebook, every raise that ends at
 * 0 °C or higher melts a glacier (Leo went back to this from melting every second raise on 2026-12-02).
 * Raising the temperature when it is maxed still counts (no TR).
 *
 * On Ganymede the whole surface is ice (board.meltsAnywhere): a melt turns any empty land space into
 * water, an ocean tile with no owner, with the same plants. There are no glaciers there: the water
 * never freezes. Placing an ocean there melts a space
 * instead, with no TR, since Ganymede has no ocean track (Leo, 2026-12-01). That melt stands in for the
 * ocean placement, so ocean-placement effects do trigger on it; melts from raising the temperature don't.
 *
 * Medea has no ocean track either (board.oceansOnLand): it starts with glaciers placed at random, and
 * placing an ocean puts water (a glacier below 0 °C) on any empty land space, with its placement
 * bonuses but no TR.
 *
 * Both go through MarsBoard.getAvailableSpacesForOcean (any empty land space) and Game.addOcean
 * (which calls placeSubstituteOcean), so every card that places an ocean works the same way.
 */
export class Glaciers {
  /** True when the board has no ocean track and placing an ocean does something else (Ganymede, Medea). */
  public static replacesOceans(game: IGame): boolean {
    return game.board.meltsAnywhere || game.board.oceansOnLand;
  }

  /** True when an ocean can be placed now, or its substitute on Ganymede and Medea. */
  public static canPlaceOcean(game: IGame): boolean {
    return game.canAddOcean() || Glaciers.replacesOceans(game);
  }

  /**
   * Ganymede and Medea: what placing an ocean on `space` does. On Ganymede it melts the space (water,
   * with the melt's plants and no placement bonus); on Medea it places water (a glacier below the
   * melting point) with its placement bonuses. Never any TR.
   *
   * `asOceanPlacement` is false for Ganymede's melts from raising the temperature, which aren't ocean
   * placements, so cards that react to one don't trigger.
   */
  public static placeSubstituteOcean(player: IPlayer, space: Space, asOceanPlacement: boolean = true): void {
    const game = player.game;
    if (game.board.meltsAnywhere) {
      game.simpleAddTile(player, space, {tileType: TileType.OCEAN});
      game.log('${0} melted ice into water', (b) => b.player(player));
      Glaciers.giveMeltPlants(player, space);
      if (asOceanPlacement) {
        game.triggerTilePlaced(player, space);
      }
    } else {
      game.addTile(player, space, {tileType: TileType.OCEAN});
    }
  }

  /**
   * Glaciers on every map (Epic variant, gameOptions.epicGlaciers), on a board without glaciers of its own.
   * As in the Epic rulebook: oceans placed below 0 °C are glaciers, and every raise that ends above 0 °C
   * melts one. Not on Ganymede (no glaciers, it melts anywhere) or a board without a temperature track
   * (Proxima). The Legacy of Mars boards with glaciers keep their own rules (melting from 0 °C).
   */
  public static epicVariant(game: IGame): boolean {
    return game.gameOptions.epicGlaciers === true &&
      game.board.meltTemperature === undefined &&
      game.max.temperatureMin < game.max.temperature;
  }

  /** True when the game has glaciers: a Legacy of Mars board with them, or the Epic variant. */
  public static inPlay(game: IGame): boolean {
    return game.board.meltTemperature !== undefined || Glaciers.epicVariant(game);
  }

  /** True when an ocean placed on `space` now goes on its glacier side. Never on Ganymede, where melts make water. */
  public static placesFrozen(game: IGame, space: Space): boolean {
    if (game.board.freezesOcean(space)) {
      return true;
    }
    if (Glaciers.epicVariant(game)) {
      return game.getTemperature() < EPIC_FREEZING_POINT;
    }
    const meltTemperature = game.board.meltTemperature;
    return meltTemperature !== undefined && !game.board.meltsAnywhere && game.getTemperature() < meltTemperature;
  }

  /** True when a raise of the temperature ending at `temperature` melts a glacier. */
  private static meltsAt(game: IGame, temperature: number): boolean {
    if (Glaciers.epicVariant(game)) {
      // Epic: "every time the temperature is raised above 0 °C".
      return temperature > EPIC_FREEZING_POINT;
    }
    const meltTemperature = game.board.meltTemperature;
    return meltTemperature !== undefined && temperature >= meltTemperature;
  }

  /** The glaciers on the board. */
  public static glaciers(game: IGame): Array<Space> {
    return game.board.spaces.filter((space) => space.tile?.tileType === TileType.OCEAN && space.tile.frozen === true);
  }

  /**
   * How many raises of a temperature rise count towards melting: the steps that end at or above the
   * melting point, plus any raises that were lost because the temperature reached its maximum.
   */
  public static meltingRaises(game: IGame, from: number, steps: number, increments: number): number {
    if (!Glaciers.inPlay(game)) {
      return 0;
    }
    let raises = 0;
    for (let step = 1; step <= steps; step++) {
      if (Glaciers.meltsAt(game, temperatureAfterSteps(game.max, from, step))) {
        raises++;
      }
    }
    return raises + Math.max(increments - steps, 0);
  }

  /** Melts a glacier for each of `raises` temperature raises by `player`. meltCount keeps the running total. */
  public static onTemperatureRaised(player: IPlayer, raises: number): void {
    const game = player.game;
    if (!Glaciers.inPlay(game)) {
      return;
    }
    for (let i = 0; i < raises; i++) {
      game.meltCount++;
      game.defer(new SimpleDeferredAction(player, () => Glaciers.selectMelt(player), Priority.PLACE_OCEAN_TILE));
    }
  }

  /**
   * Glaciers on every map (Epic variant): how many of a raise of `steps` steps may melt a glacier instead,
   * because the temperature is below 0 °C when that step would be taken. Also on the Legacy of Mars boards
   * with glaciers (Mars, Medea) when the variant is on. Not for World Government Terraforming.
   */
  public static meltInsteadChoices(player: IPlayer, steps: number): number {
    const game = player.game;
    if (game.gameOptions.epicGlaciers !== true || !Glaciers.inPlay(game) || game.board.meltsAnywhere || game.phase === Phase.SOLAR) {
      return 0;
    }
    let eligible = 0;
    for (let i = 0; i < steps; i++) {
      if (temperatureAfterSteps(game.max, game.getTemperature(), i) < EPIC_FREEZING_POINT) {
        eligible++;
      }
    }
    return Math.min(eligible, Glaciers.glaciers(game).length);
  }

  /**
   * Asks `player`, who is about to raise the temperature `steps` steps, whether to melt up to `choices`
   * glaciers instead. `raise(n)` raises the temperature the remaining n steps (n may be 0).
   */
  public static chooseMeltInstead(player: IPlayer, steps: number, choices: number, raise: (steps: number) => void): OrOptions {
    const options: Array<SelectOption> = [];
    options.push(new SelectOption(steps === 1 ? 'Raise the temperature' : message('Raise the temperature ${0} steps', (b) => b.number(steps))).andThen(() => {
      raise(steps);
      return undefined;
    }));
    for (let melts = 1; melts <= choices; melts++) {
      const rest = steps - melts;
      const title = rest === 0 ?
        (melts === 1 ? message('Melt a glacier instead') : message('Melt ${0} glaciers instead', (b) => b.number(melts))) :
        message('Melt ${0} glacier(s) instead and raise the temperature ${1} step(s)', (b) => b.number(melts).number(rest));
      options.push(new SelectOption(title).andThen(() => {
        const game = player.game;
        game.log('${0} melted ${1} glacier(s) instead of raising the temperature', (b) => b.player(player).number(melts));
        for (let i = 0; i < melts; i++) {
          game.meltCount++;
          game.defer(new SimpleDeferredAction(player, () => Glaciers.selectGlacier(player), Priority.PLACE_OCEAN_TILE));
        }
        if (rest > 0) {
          raise(rest);
        }
        return undefined;
      }));
    }
    return new OrOptions(...options).setTitle('Glaciers: raise the temperature, or melt a glacier instead?');
  }

  /** True when raising the maxed temperature would still melt something. */
  public static canStillMelt(game: IGame): boolean {
    if (!Glaciers.inPlay(game)) {
      return false;
    }
    if (game.board.meltsAnywhere) {
      return game.board.getSpaces(SpaceType.LAND).some((space) => space.tile === undefined);
    }
    return Glaciers.glaciers(game).length > 0;
  }

  /** The choice of what to melt: a glacier, or on Ganymede any empty land space. */
  public static selectMelt(player: IPlayer, title?: string, then?: (space: Space) => void): SelectSpace | undefined {
    return player.game.board.meltsAnywhere ? Glaciers.selectIceToMelt(player, title, then) : Glaciers.selectGlacier(player);
  }

  /** Ganymede: melt an empty land space into water. */
  private static selectIceToMelt(player: IPlayer, title: string = 'Select a space of ice to melt into water', then?: (space: Space) => void): SelectSpace | undefined {
    const game = player.game;
    const spaces = game.board.getAvailableSpacesOnLand(player, undefined, false);
    if (spaces.length === 0) {
      return undefined;
    }
    return new SelectSpace(title, spaces).andThen((space) => {
      Glaciers.placeSubstituteOcean(player, space, /* asOceanPlacement= */ false);
      then?.(space);
      return undefined;
    });
  }

  private static selectGlacier(player: IPlayer): SelectSpace | undefined {
    const glaciers = Glaciers.glaciers(player.game);
    if (glaciers.length === 0) {
      return undefined;
    }
    return new SelectSpace('Select a glacier to melt', glaciers).andThen((space) => {
      Glaciers.melt(player, space);
      return undefined;
    });
  }

  /** Melts the glacier on `space`: `player` gains 1 plant and each adjacent tile gives its owner 1 plant. */
  public static melt(player: IPlayer, space: Space): void {
    const game = player.game;
    if (space.tile === undefined) {
      return;
    }
    space.tile = {...space.tile};
    delete space.tile.frozen;
    game.log('${0} melted a glacier', (b) => b.player(player));
    Glaciers.giveMeltPlants(player, space);
  }

  /** The melter gains 1 plant, and each tile next to the melted space gives its owner 1 plant. */
  private static giveMeltPlants(player: IPlayer, space: Space): void {
    const game = player.game;
    player.stock.add(Resource.PLANTS, 1, {log: true});
    for (const adjacent of game.board.getAdjacentSpaces(space)) {
      const owner = adjacent.player;
      if (adjacent.tile !== undefined && owner !== undefined && game.players.includes(owner)) {
        owner.stock.add(Resource.PLANTS, 1, {log: true});
      }
    }
  }
}
