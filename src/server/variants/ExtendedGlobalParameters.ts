import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {EpicHooks} from '../cards/epic/EpicHooks';
import {Glaciers} from '../boards/Glaciers';
import {Warning} from '../../common/cards/Warning';

/**
 * Extended global parameters (Epic rulebook variant, `gameOptions.extendedGlobalParameters`).
 *
 * - Oceans can still be placed after the board's ocean maximum. These extra oceans give no TR (and so
 *   no Turmoil or ocean-track rewards), but everything else works as usual: placement bonuses, adjacency,
 *   effects that trigger on ocean placement, milestones and awards. They still need an empty ocean space.
 * - Once the temperature is maxed, every player may use heat as M€, like Helion.
 *
 * Works on every board. Boards without an ocean track (Legacy of Mars, Ganymede and Medea) are unaffected,
 * since their oceans are never maxed.
 */
export class ExtendedGlobalParameters {
  public static isEnabled(game: IGame): boolean {
    return game.gameOptions.extendedGlobalParameters === true;
  }

  /** True when the ocean track is full and more oceans may still go on the board (no TR for them). */
  public static oceansPastMax(player: IPlayer): boolean {
    const game = player.game;
    if (game.canAddOcean() || Glaciers.replacesOceans(game)) {
      return false;
    }
    return ExtendedGlobalParameters.isEnabled(game) || EpicHooks.oceansPastMax(player);
  }

  /** True when an extra ocean (past the maximum) could be placed now: the rule applies and a space is free. */
  public static canPlaceExtraOcean(player: IPlayer): boolean {
    return ExtendedGlobalParameters.oceansPastMax(player) &&
      player.game.board.getAvailableSpacesForOcean(player).length > 0;
  }

  /**
   * The warning to show on a card or standard project that places an ocean once the track is full:
   * 'extraoceans' when the ocean still goes on the board (no TR), 'maxoceans' when nothing is placed.
   */
  public static maxOceansWarning(player: IPlayer): Warning {
    return ExtendedGlobalParameters.canPlaceExtraOcean(player) ? 'extraoceans' : 'maxoceans';
  }

  /** True when heat may be used as M€ because the temperature is maxed. */
  public static heatAsMegacredits(game: IGame): boolean {
    return ExtendedGlobalParameters.isEnabled(game) && game.getTemperature() >= game.max.temperature;
  }
}
