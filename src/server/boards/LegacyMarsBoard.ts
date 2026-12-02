import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {BoardName} from '../../common/boards/BoardName';
import {SpaceType} from '../../common/boards/SpaceType';
import {getGlobalParameterMaximums} from '../../common/boards/GlobalParameterMaximums';
import {GLACIER_MELT_TEMPERATURE, LEGACY_MARS_OCEAN_BONUS_COSTS, LEGACY_SLOTS, OFF_PLANET_BONUS_SPACES} from '../../common/boards/legacyMaps';
import {Random} from '../../common/utils/Random';
import {GameOptions} from '../game/GameOptions';
import {BoardBuilder} from './BoardBuilder';
import {SpaceCosts} from './Board';
import {MarsBoard} from './MarsBoard';
import {Space} from './Space';

/**
 * The Legacy of Mars, Mission 1: Mars. The standard 61-space shape with 18 ocean areas, mostly in the
 * north, and 15 oceans to place. Oxygen starts at 2%.
 *
 * Below 0 °C oceans are placed as glaciers; they count as oceans in every way, and melt as the
 * temperature rises past 0 °C (see Glaciers.ts).
 *
 * Two north pole spaces let you pay 10 M€ or 8 M€ to place an ocean as a placement bonus. The eight
 * space areas around the planet hold the off-Mars spaces, each with a printed bonus (see legacyMaps.ts).
 */
export class LegacyMarsBoard extends MarsBoard {
  public override readonly meltTemperature = GLACIER_MELT_TEMPERATURE;

  public static newInstance(gameOptions: GameOptions, rng: Random): LegacyMarsBoard {
    const builder = new BoardBuilder(gameOptions, rng);

    const PLANT = SpaceBonus.PLANT;
    const STEEL = SpaceBonus.STEEL;
    const CARD = SpaceBonus.DRAW_CARD;
    const TITANIUM = SpaceBonus.TITANIUM;
    const OCEAN = SpaceBonus.OCEAN;

    // y=0 (the north pole: pay 10 M€ / 8 M€ for an ocean)
    builder.row((r) => r.ocean().land(OCEAN).doNotShuffleLastSpace().land(OCEAN).doNotShuffleLastSpace().ocean(CARD, STEEL).ocean());
    // y=1
    builder.row((r) => r.ocean(STEEL).ocean(CARD, CARD).land().ocean().land().ocean(TITANIUM));
    // y=2
    builder.row((r) => r.ocean().ocean().ocean().land().land(STEEL).ocean().ocean());
    // y=3
    builder.row((r) => r.land().ocean(STEEL).ocean().land().land(STEEL).land().ocean().ocean(PLANT));
    // y=4
    builder.row((r) => r.land(PLANT).land(CARD, STEEL).land(STEEL).land(TITANIUM, TITANIUM).land(TITANIUM).land(STEEL, STEEL).land(STEEL).land().land(PLANT));
    // y=5
    builder.row((r) => r.land(CARD, PLANT, STEEL).land().land().land().land().land(STEEL, STEEL).land(STEEL, STEEL).ocean(PLANT));
    // y=6
    builder.row((r) => r.land(PLANT).land(PLANT).land(STEEL).land().land().land(PLANT).ocean(PLANT, TITANIUM));
    // y=7 (the last space's Innovation card is a plain card here)
    builder.row((r) => r.land(PLANT, PLANT).land(PLANT).land(STEEL, PLANT).land(PLANT).land(PLANT).land(CARD));
    // y=8
    builder.row((r) => r.land(PLANT, PLANT).land(PLANT, PLANT).land(PLANT, PLANT).land(PLANT, PLANT).land(PLANT));

    const spaces = builder.build();
    assignSlotBonuses(BoardName.LEGACY_MARS, spaces, rng);
    return new LegacyMarsBoard(spaces);
  }

  public constructor(spaces: ReadonlyArray<Space>) {
    super(spaces, undefined, getGlobalParameterMaximums(BoardName.LEGACY_MARS));
  }

  public override oceanBonusCost(space?: Space): number {
    return (space === undefined ? undefined : LEGACY_MARS_OCEAN_BONUS_COSTS[space.id]) ?? super.oceanBonusCost();
  }

  public override spaceCosts(space: Space): SpaceCosts {
    const costs = super.spaceCosts(space);
    const oceanCost = LEGACY_MARS_OCEAN_BONUS_COSTS[space.id];
    if (oceanCost !== undefined && space.bonus.includes(SpaceBonus.OCEAN)) {
      costs.megacredits = oceanCost;
      costs.tr.oceans = 1;
    }
    return costs;
  }
}

/**
 * Hands out the bonuses printed on the board's space areas to the off-Mars spaces in the game, at
 * random: which spaces get one and which bonus each gets changes from game to game, so no space (and
 * no card that builds there) is always the lucky one (Leo, 2026-12-02). With more off-Mars spaces
 * than bonuses, the rest get none.
 */
export function assignSlotBonuses(boardName: BoardName, spaces: Array<Space>, rng: Random): void {
  const bonuses = [...(LEGACY_SLOTS[boardName] ?? [])];
  const eligible = spaces.filter((s) => s.spaceType === SpaceType.COLONY && OFF_PLANET_BONUS_SPACES.includes(s.id));
  shuffleInPlace(bonuses, rng);
  shuffleInPlace(eligible, rng);
  eligible.forEach((space, idx) => {
    if (idx < bonuses.length) {
      space.bonus = [...bonuses[idx]];
    }
  });
}

function shuffleInPlace<T>(array: Array<T>, rng: Random): void {
  for (let i = array.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
}
