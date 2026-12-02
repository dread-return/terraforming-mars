import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {BoardName} from '../../common/boards/BoardName';
import {SpaceType} from '../../common/boards/SpaceType';
import {TileType} from '../../common/TileType';
import {getGlobalParameterMaximums} from '../../common/boards/GlobalParameterMaximums';
import {GLACIER_MELT_TEMPERATURE, LEGACY_MEDEA_STARTING_GLACIERS} from '../../common/boards/legacyMaps';
import {Random} from '../../common/utils/Random';
import {GameOptions} from '../game/GameOptions';
import {BoardBuilder} from './BoardBuilder';
import {MarsBoard} from './MarsBoard';
import {Space} from './Space';
import {assignSlotBonuses} from './LegacyMarsBoard';

/**
 * The Legacy of Mars, Mission 3: Medea. The standard 61-space shape with 8 volcanic areas and no ocean
 * areas. There is no ocean track: Medea starts with 11 glaciers on random land spaces, which melt as
 * the temperature rises past 0 °C, and placing an ocean puts water (a glacier below 0 °C) on any empty
 * land space, with no TR (see Glaciers.ts).
 *
 * Oxygen runs from 7% to 23%, temperature from -20 to +8 °C, and radiation protection from 10 to
 * 36 µT (see Radiation.ts). Medea has its own standard projects (Radiation protection, Titanium
 * mining area, Mohole) and no Asteroid project, and an orbit track to cross before visiting the
 * planets (see Orbit.ts).
 */
export class LegacyMedeaBoard extends MarsBoard {
  public override readonly meltTemperature = GLACIER_MELT_TEMPERATURE;
  public override readonly oceansOnLand = true;

  public static newInstance(gameOptions: GameOptions, rng: Random): LegacyMedeaBoard {
    const builder = new BoardBuilder(gameOptions, rng);

    const PLANT = SpaceBonus.PLANT;
    const STEEL = SpaceBonus.STEEL;
    const CARD = SpaceBonus.DRAW_CARD;
    const TITANIUM = SpaceBonus.TITANIUM;

    // y=0 (the Innovation card space gives a plain card here)
    builder.row((r) => r.land().land(CARD).land().land(TITANIUM).land());
    // y=1
    builder.row((r) => r.land().land(STEEL).volcanic(STEEL, STEEL).land().volcanic(TITANIUM).land(TITANIUM));
    // y=2
    builder.row((r) => r.land().land(TITANIUM).land(CARD).land().land().land(STEEL).volcanic(STEEL));
    // y=3
    builder.row((r) => r.volcanic(TITANIUM).land(PLANT).land().land(PLANT, PLANT).land().land(PLANT, STEEL).land(PLANT).land(TITANIUM, PLANT));
    // y=4
    builder.row((r) => r.land().land(PLANT).land(PLANT).land().land(PLANT, CARD).land(PLANT).land().land(PLANT).land());
    // y=5
    builder.row((r) => r.land(PLANT).land(STEEL).land(PLANT).land(PLANT).volcanic(TITANIUM).land(PLANT).land(PLANT).land(PLANT));
    // y=6
    builder.row((r) => r.land(TITANIUM).volcanic(STEEL).land().volcanic(TITANIUM).land(TITANIUM).land(STEEL).land());
    // y=7 (the Innovation card space gives a plain card here)
    builder.row((r) => r.land().land(CARD).land(STEEL).land().land(STEEL).land(STEEL));
    // y=8
    builder.row((r) => r.land().land().land(TITANIUM).volcanic(TITANIUM).land());

    const spaces = builder.build();
    assignSlotBonuses(BoardName.LEGACY_MEDEA, spaces, rng);
    placeStartingGlaciers(spaces, rng);
    return new LegacyMedeaBoard(spaces);
  }

  public constructor(spaces: ReadonlyArray<Space>) {
    super(spaces, undefined, getGlobalParameterMaximums(BoardName.LEGACY_MEDEA));
  }
}

/** Medea's 11 starting glaciers, on random land spaces that aren't volcanic. */
function placeStartingGlaciers(spaces: ReadonlyArray<Space>, rng: Random): void {
  const candidates = spaces.filter((space) => space.spaceType === SpaceType.LAND && space.volcanic !== true);
  for (let i = 0; i < LEGACY_MEDEA_STARTING_GLACIERS && candidates.length > 0; i++) {
    const [space] = candidates.splice(rng.nextInt(candidates.length), 1);
    space.tile = {tileType: TileType.OCEAN, frozen: true};
  }
}
