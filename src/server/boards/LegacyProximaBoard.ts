import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {BoardName} from '../../common/boards/BoardName';
import {getGlobalParameterMaximums} from '../../common/boards/GlobalParameterMaximums';
import {PROXIMA_TILES_PER_ROW, proximaZone} from '../../common/boards/proxima';
import {Random} from '../../common/utils/Random';
import {GameOptions} from '../game/GameOptions';
import {BoardBuilder} from './BoardBuilder';
import {MarsBoard} from './MarsBoard';
import {Space} from './Space';
import {assignSlotBonuses} from './LegacyMarsBoard';
import {AMAZONIS_PLANITIA_A9} from './AmazonisPlanitiaBoard';
import {CanAffordOptions, IPlayer} from '../IPlayer';
import {SpaceType} from '../../common/boards/SpaceType';

/**
 * The Legacy of Mars, Mission 4: Proxima, a tidally locked planet. 78 spaces in rows of 6 to 11 and
 * back to 8 (the top nine rows of Amazonis Planitia's shape), in four zones from the sunlit side to
 * the dark side (see proxima.ts):
 *
 * - Furnace Zone (rows 1-2): you can only build on a space you have reserved, with the Protection
 *   standard project (5 M€ and 1 energy) or anything else that reserves a space (Land Claim…).
 * - Desert Zone (rows 3-4): no greenery. Its oceans are water.
 * - Twilight Zone (rows 5-6): the only place for greenery. Protection can't reserve here.
 * - Frozen Zone (rows 7-9): no greenery. Its oceans are ice, which never melts: there is no
 *   temperature track, so it only looks different.
 *
 * Cities also score 1 VP for each adjacent ocean. Oxygen runs from 0 to 14%, there are 11 oceans, and
 * radiation protection runs from 0 to 32 µT (see Radiation.ts). Heat can't raise a temperature, so
 * Twilight farming (4 heat for 2 plants) takes the place of converting heat.
 */
export class LegacyProximaBoard extends MarsBoard {
  public override readonly A9 = AMAZONIS_PLANITIA_A9;
  public override readonly citiesScoreAdjacentOceans = true;

  public static newInstance(gameOptions: GameOptions, rng: Random): LegacyProximaBoard {
    const builder = new BoardBuilder(gameOptions, rng, PROXIMA_TILES_PER_ROW);

    const PLANT = SpaceBonus.PLANT;
    const STEEL = SpaceBonus.STEEL;
    const CARD = SpaceBonus.DRAW_CARD;
    const TITANIUM = SpaceBonus.TITANIUM;
    const ENERGY = SpaceBonus.ENERGY;
    const HEAT = SpaceBonus.HEAT;
    const ENERGY_PRODUCTION = SpaceBonus.ENERGY_PRODUCTION;
    const HEAT_PRODUCTION = SpaceBonus.HEAT_PRODUCTION;

    // Furnace Zone
    // y=0
    builder.row((r) => r.volcanic(ENERGY_PRODUCTION).volcanic(TITANIUM, TITANIUM).land(STEEL).land(ENERGY, ENERGY, ENERGY).volcanic(ENERGY_PRODUCTION).land(STEEL));
    // y=1
    builder.row((r) => r.land(ENERGY, HEAT, HEAT).land(TITANIUM).volcanic(STEEL, STEEL).volcanic(TITANIUM).land(ENERGY, ENERGY).volcanic(HEAT_PRODUCTION).land(STEEL));
    // Desert Zone
    // y=2
    builder.row((r) => r.land().land(STEEL).ocean().ocean(PLANT).land().ocean().land().land(STEEL));
    // y=3
    builder.row((r) => r.land(TITANIUM).land().land().land().land().ocean(PLANT).ocean(PLANT).ocean().land());
    // Twilight Zone
    // y=4
    builder.row((r) => r.land(PLANT).land(PLANT).land(PLANT).land(PLANT).land(PLANT).ocean(PLANT).land(PLANT).land(PLANT).land(PLANT).land(PLANT));
    // y=5
    builder.row((r) => r.land().land(PLANT).ocean(PLANT, PLANT).land(PLANT).land(PLANT).land(PLANT, PLANT).land(PLANT).land(PLANT).land(PLANT).land(PLANT, TITANIUM).land(PLANT));
    // Frozen Zone
    // y=6
    builder.row((r) => r.ocean().ocean(PLANT).land(STEEL).land().land().land(TITANIUM).land().ocean(STEEL).ocean().land());
    // y=7
    builder.row((r) => r.ocean(CARD).land().ocean(CARD, CARD).land(TITANIUM).land(STEEL, STEEL).land(STEEL).ocean(STEEL).land(CARD).land());
    // y=8 (the Innovation card space gives a plain card here)
    builder.row((r) => r.land(CARD, STEEL).land(STEEL).ocean().land(CARD).land().land(STEEL, STEEL, STEEL).land(STEEL).land());

    const spaces = builder.build();
    if (gameOptions.shuffleMapOption) {
      keepOceansOutOfTheFurnace(spaces, rng);
    }
    assignSlotBonuses(BoardName.LEGACY_PROXIMA, spaces, rng);
    return new LegacyProximaBoard(spaces);
  }

  public constructor(spaces: ReadonlyArray<Space>) {
    super(spaces, undefined, getGlobalParameterMaximums(BoardName.LEGACY_PROXIMA));
  }

  /** The Furnace Zone needs your own reservation. */
  protected override canBuildOn(player: IPlayer, space: Space): boolean {
    return proximaZone(space.id) !== 'furnace' || space.player === player;
  }

  /** Ice in the Frozen Zone, water elsewhere. */
  public override freezesOcean(space: Space): boolean {
    return proximaZone(space.id) === 'frozen';
  }

  /**
   * Greenery only goes in the Twilight Zone: next to one of your tiles there if you can, otherwise
   * on any available space there.
   */
  public override getAvailableSpacesForGreenery(player: IPlayer, canAffordOptions?: CanAffordOptions): ReadonlyArray<Space> {
    const inTwilight = (space: Space) => proximaZone(space.id) === 'twilight';
    const preferred = super.getAvailableSpacesForGreenery(player, canAffordOptions).filter(inTwilight);
    if (preferred.length > 0) {
      return preferred;
    }
    return this.filterSpacesAroundRedCity(this.getAvailableSpacesOnLand(player, canAffordOptions)).filter(inTwilight);
  }

  /** The spaces the Protection standard project can reserve: any free land space outside the Twilight Zone. */
  public getProtectableSpaces(): ReadonlyArray<Space> {
    return this.getNonReservedLandSpaces().filter((space) => proximaZone(space.id) !== 'twilight');
  }
}

/**
 * With the map randomized, ocean areas and bonuses move around as on any map (the zones stay by row),
 * but no ocean area may end up in the Furnace Zone (Leo, 2026-12-02). Each one that does swaps its
 * area type with a random land space below the Furnace Zone; the bonuses stay where the shuffle put
 * them.
 */
function keepOceansOutOfTheFurnace(spaces: ReadonlyArray<Space>, rng: Random): void {
  for (const space of spaces) {
    if (space.spaceType !== SpaceType.OCEAN || proximaZone(space.id) !== 'furnace') {
      continue;
    }
    const land = spaces.filter((s) => s.spaceType === SpaceType.LAND && s.volcanic !== true &&
      proximaZone(s.id) !== undefined && proximaZone(s.id) !== 'furnace');
    const swap = land[rng.nextInt(land.length)];
    space.spaceType = SpaceType.LAND;
    swap.spaceType = SpaceType.OCEAN;
  }
}
