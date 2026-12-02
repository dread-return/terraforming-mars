import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {BoardName} from '../../common/boards/BoardName';
import {getGlobalParameterMaximums} from '../../common/boards/GlobalParameterMaximums';
import {GLACIER_MELT_TEMPERATURE} from '../../common/boards/legacyMaps';
import {Random} from '../../common/utils/Random';
import {GameOptions} from '../game/GameOptions';
import {BoardBuilder} from './BoardBuilder';
import {MarsBoard} from './MarsBoard';
import {Space} from './Space';
import {assignSlotBonuses} from './LegacyMarsBoard';

/**
 * The Legacy of Mars, Mission 2: Ganymede, the ice moon. The standard 61-space shape with no ocean
 * areas: the whole surface is ice, and there are no oceans to place.
 *
 * Oxygen runs from 1% to 14% and the temperature from -150 °C to +2 °C in uneven steps (see
 * GlobalParameterMaximums.ts); only those two end the game. From 0 °C, melting turns any empty land
 * space into water, and placing an ocean melts a space instead (see Glaciers.ts). Players can also
 * visit the planets in orbit (see Orbit.ts).
 */
export class LegacyGanymedeBoard extends MarsBoard {
  public override readonly meltTemperature = GLACIER_MELT_TEMPERATURE;
  public override readonly meltsAnywhere = true;

  public static newInstance(gameOptions: GameOptions, rng: Random): LegacyGanymedeBoard {
    const builder = new BoardBuilder(gameOptions, rng);

    const PLANT = SpaceBonus.PLANT;
    const STEEL = SpaceBonus.STEEL;
    const CARD = SpaceBonus.DRAW_CARD;
    const TITANIUM = SpaceBonus.TITANIUM;
    const MICROBE = SpaceBonus.MICROBE;
    const MC = SpaceBonus.MEGACREDITS;

    // y=0
    builder.row((r) => r.land(STEEL, STEEL).land().land(TITANIUM, TITANIUM).land().land(MC, MC, MC, STEEL));
    // y=1
    builder.row((r) => r.land(STEEL, STEEL, STEEL).land().land(TITANIUM).land(STEEL).land(STEEL, STEEL).land(STEEL));
    // y=2
    builder.row((r) => r.land(STEEL).land().land(STEEL).land(CARD, PLANT).land().land().land());
    // y=3
    builder.row((r) => r.land(PLANT).land(PLANT, STEEL).land().land(PLANT).land(PLANT, PLANT).land(PLANT, CARD).land(PLANT).land(PLANT, PLANT, PLANT));
    // y=4
    builder.row((r) => r.land(PLANT, PLANT).land(PLANT, PLANT).land(PLANT, PLANT).land(PLANT).land(PLANT, PLANT).land(PLANT).land().land().land(PLANT, PLANT));
    // y=5 (the Innovation card space gives a plain card here)
    builder.row((r) => r.land(PLANT, TITANIUM).land(PLANT).land(PLANT).land().land(PLANT).land(TITANIUM).land(CARD, PLANT).land(MC, MC, MC, STEEL));
    // y=6
    builder.row((r) => r.land().land().land().land(MICROBE, MICROBE).land().land().land(STEEL));
    // y=7
    builder.row((r) => r.land(MC, MC, MC, MC).land(CARD).land().land(STEEL, MICROBE).land(TITANIUM).land(MC, MC, MC, MC, MC));
    // y=8
    builder.row((r) => r.land(MC, MC, MC, MC, MC).land(MC, MC, MC).land(STEEL, STEEL).land(CARD, CARD).land());

    const spaces = builder.build();
    assignSlotBonuses(BoardName.LEGACY_GANYMEDE, spaces, rng);
    return new LegacyGanymedeBoard(spaces);
  }

  public constructor(spaces: ReadonlyArray<Space>) {
    super(spaces, undefined, getGlobalParameterMaximums(BoardName.LEGACY_GANYMEDE));
  }
}
