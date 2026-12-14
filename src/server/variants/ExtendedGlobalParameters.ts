import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {EpicHooks} from '../cards/epic/EpicHooks';
import {Glaciers} from '../boards/Glaciers';
import {Warning} from '../../common/cards/Warning';
import {GameOptions} from '../game/GameOptions';

/**
 * The two halves of the Epic rulebook's "Extended global parameters", each its own game option
 * (they were one option until 2026-12-14; see migrateExtendedGlobalParameters):
 *
 * - Extra oceans (`gameOptions.extraOceans`): oceans can still be placed after the board's ocean maximum.
 *   These extra oceans give no TR (and so no Turmoil or ocean-track rewards), but everything else works as
 *   usual: placement bonuses, adjacency, effects that trigger on ocean placement, milestones and awards.
 *   They still need an empty ocean space.
 * - Heat as M€ at max temperature (`gameOptions.heatAtMaxTemperature`): once the temperature is maxed,
 *   every player may use heat as M€, like Helion.
 *
 * Work on every board. Boards without an ocean track (Legacy of Mars, Ganymede and Medea) have no extra
 * oceans, since their oceans are never maxed.
 */
export class ExtendedGlobalParameters {
  /** True when the Extra oceans option is on. */
  public static isEnabled(game: IGame): boolean {
    return game.gameOptions.extraOceans === true;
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
    return game.gameOptions.heatAtMaxTemperature === true && game.getTemperature() >= game.max.temperature;
  }
}

/**
 * Saved games from before 2026-12-14 have the combined `extendedGlobalParameters` option. It becomes the two
 * separate options, both on (or both off).
 */
export function migrateExtendedGlobalParameters(gameOptions: GameOptions): void {
  const old = gameOptions as GameOptions & {extendedGlobalParameters?: boolean};
  if (old.extendedGlobalParameters !== undefined) {
    gameOptions.extraOceans ??= old.extendedGlobalParameters;
    gameOptions.heatAtMaxTemperature ??= old.extendedGlobalParameters;
    delete old.extendedGlobalParameters;
  }
}
