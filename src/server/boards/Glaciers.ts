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

/**
 * Glaciers, from The Legacy of Mars (rulebook p.3).
 *
 * On a board with glaciers, an ocean placed while the temperature is below the melting point (0 °C)
 * goes on its glacier side. A glacier counts as an ocean in every way.
 *
 * Raising the temperature melts glaciers: the player who raised it flips a glacier of their choice to
 * its water side, gains 1 plant (no placement bonus), and each tile next to the glacier gives its owner
 * 1 plant. In the rulebook every raise to 0 °C or higher melts a glacier; this fork melts one every
 * second such raise (Leo's house rule, 2026-12-01): the raise that reaches the melting point melts
 * one, then every second raise after it. Raising the temperature when it is maxed still counts (no TR).
 *
 * On Ganymede the whole surface is ice (board.meltsAnywhere): a melt turns any empty land space into
 * water, an ocean tile with no owner, with the same plants. Placing an ocean there melts a space
 * instead, with no TR, since Ganymede has no ocean track (Leo, 2026-12-01).
 */
export class Glaciers {
  /** True when the game's board has glaciers. */
  public static inPlay(game: IGame): boolean {
    return game.board.meltTemperature !== undefined;
  }

  /** True when an ocean placed on `space` now goes on its glacier side. */
  public static placesFrozen(game: IGame, _space: Space): boolean {
    const meltTemperature = game.board.meltTemperature;
    return meltTemperature !== undefined && game.getTemperature() < meltTemperature;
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
    const meltTemperature = game.board.meltTemperature;
    if (meltTemperature === undefined) {
      return 0;
    }
    let raises = 0;
    for (let step = 1; step <= steps; step++) {
      if (temperatureAfterSteps(game.max, from, step) >= meltTemperature) {
        raises++;
      }
    }
    return raises + Math.max(increments - steps, 0);
  }

  /** Counts `raises` temperature raises by `player` towards melting, and melts a glacier every second one. */
  public static onTemperatureRaised(player: IPlayer, raises: number): void {
    const game = player.game;
    if (!Glaciers.inPlay(game)) {
      return;
    }
    for (let i = 0; i < raises; i++) {
      game.meltCount++;
      if (game.meltCount % 2 === 1) {
        game.defer(new SimpleDeferredAction(player, () => Glaciers.selectMelt(player), Priority.PLACE_OCEAN_TILE));
      }
    }
  }

  /** True when raising the maxed temperature would still melt a glacier now or on the next raise. */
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
      game.simpleAddTile(player, space, {tileType: TileType.OCEAN});
      Glaciers.giveMeltPlants(player, space);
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
