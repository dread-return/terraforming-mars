import {Phase} from '../../common/Phase';
import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {CardName} from '../../common/cards/CardName';
import {grantGlobalParameterTrackBonuses} from './GlobalParameterTracks';

/**
 * Radiation protection, from The Legacy of Mars (Medea and Proxima): a global parameter in µT.
 *
 * Like Venus, each step raises the player's TR, the track's printed bonuses are granted on the way
 * up, and on its boards it has to be maxed for the game to end. It is raised by:
 *  - the Radiation protection standard project, and the boards' own track bonuses;
 *  - (with Nuclear) each step of the contamination track, one way only (Leo, 2026-12-02);
 *  - the magnetic-field cards below, whose TR becomes radiation steps on these boards only, and the
 *    shielding cards, which raise it 1 step when played there.
 * On every other board none of this applies and those cards play exactly as printed.
 */
export class Radiation {
  /**
   * Cards about magnetic fields and shielding. On a radiation board, the TR they give becomes the
   * same number of radiation steps (each still worth a TR); any TR past the top of the track stays TR.
   */
  public static readonly MAGNETIC_FIELD_CARDS: ReadonlySet<CardName> = new Set([
    CardName.MAGNETIC_FIELD_GENERATORS,
    CardName.MAGNETIC_FIELD_GENERATORS_PROMO,
    CardName.MAGNETIC_FIELD_DOME,
    CardName.MAGNETIC_SHIELD,
    CardName.MAGNETIC_FIELD_GENERATORS_ARES,
  ]);

  /**
   * Shielding cards with no TR of their own: on a radiation board they raise radiation 1 step when
   * played (Leo, 2026-12-02).
   */
  public static readonly SHIELDING_CARDS: ReadonlySet<CardName> = new Set([
    CardName.RADIATION_SHIELDING,
    CardName.SHIELDING_DRONES,
  ]);

  /** Called when `player` plays a project card. */
  public static onCardPlayed(player: IPlayer, cardName: CardName): void {
    if (Radiation.inPlay(player.game) && Radiation.SHIELDING_CARDS.has(cardName)) {
      Radiation.increase(player, 1);
    }
  }

  public static inPlay(game: IGame): boolean {
    return game.max.radiation !== undefined;
  }

  public static stepsLeft(game: IGame): number {
    const track = game.max.radiation;
    if (track === undefined) {
      return 0;
    }
    return Math.max(0, Math.round((track.max - game.radiation) / track.step));
  }

  public static isMaxed(game: IGame): boolean {
    return !Radiation.inPlay(game) || Radiation.stepsLeft(game) === 0;
  }

  /**
   * Raises radiation up to `steps` steps, with a TR and the track bonuses for each. Returns how
   * many steps it actually rose.
   */
  public static increase(player: IPlayer, steps: number): number {
    const game = player.game;
    const track = game.max.radiation;
    if (track === undefined || steps <= 0) {
      return 0;
    }
    const raised = Math.min(steps, Radiation.stepsLeft(game));
    if (raised === 0) {
      return 0;
    }
    const from = game.radiation;
    const to = from + raised * track.step;
    game.radiation = to;
    game.log('${0} raised radiation protection ${1} step(s)', (b) => b.player(player).number(raised));
    // Like the other global parameters, no TR in the solar phase (World Government Terraforming).
    if (game.phase !== Phase.SOLAR) {
      player.increaseTerraformRating(raised);
    }
    grantGlobalParameterTrackBonuses(player, 'radiation', from, to);
    return raised;
  }

  /**
   * For the magnetic-field cards: on a radiation board, turns `tr` TR into radiation steps where the
   * track has room, and returns the TR left over to grant as usual. Elsewhere returns `tr` unchanged.
   */
  public static trAsRadiation(player: IPlayer, cardName: CardName, tr: number): number {
    if (!Radiation.inPlay(player.game) || !Radiation.MAGNETIC_FIELD_CARDS.has(cardName) || tr <= 0) {
      return tr;
    }
    return tr - Radiation.increase(player, tr);
  }

  /** Nuclear: each contamination step also raises radiation on the radiation boards. */
  public static onContamination(player: IPlayer): void {
    if (Radiation.inPlay(player.game)) {
      Radiation.increase(player, 1);
    }
  }
}
