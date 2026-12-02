import * as constants from '@/common/constants';
import {BoardName} from '@/common/boards/BoardName';
import {IPlayer} from '@/server/IPlayer';
import {PlaceOceanTile} from '@/server/deferredActions/PlaceOceanTile';
import {BuildColony} from '@/server/deferredActions/BuildColony';
import {Phase} from '@/common/Phase';
import {Resource} from '@/common/Resource';
import {AMAZONIS_PLANITIA_VENUS_THRESHOLDS, GIGA_VENUS_THRESHOLDS, STANDARD_VENUS_THRESHOLDS, VENUS_PHASE_2_VENUS_THRESHOLDS} from '@/common/venusNext/VenusTrack';

/**
 * A bonus printed on a global-parameter track, granted to the player who raises the parameter
 * across the threshold value (upward).
 *
 * Player benefits (production, cards, a colony, TR) are skipped during the solar (World Government)
 * phase; `ocean`/`temperature` apply regardless and can cascade.
 */
export type GlobalParameterTrackBonus =
  'heatproduction' |
  'ocean' |
  'temperature' |
  'plant' |
  'drawcard' |
  'colony' |
  'tr' |
  // Legacy of Mars, Ganymede: 1 steel, 1 titanium, 4 heat.
  'steel' |
  'titanium' |
  'heat4';

/**
 * A threshold on a global-parameter track and the bonus granted when the track rises from below
 * `value` to at-or-above it.
 */
export type GlobalParameterThreshold = {
  value: number;
  bonus: GlobalParameterTrackBonus;
};

/**
 * The bonuses printed along a map's temperature, oxygen and Venus tracks.
 *
 * Standard maps share the classic layout (heat production at -24/-20C, an ocean at 0C, a temperature
 * step at 8% oxygen, a card at 8% Venus, TR at 16% Venus). The larger Amazonis Planitia, with its
 * longer tracks, spreads out a richer set of bonuses.
 */
export type GlobalParameterTracks = {
  temperature: ReadonlyArray<GlobalParameterThreshold>;
  oxygen: ReadonlyArray<GlobalParameterThreshold>;
  venus: ReadonlyArray<GlobalParameterThreshold>;
};

const STANDARD: GlobalParameterTracks = {
  temperature: [
    {value: constants.TEMPERATURE_BONUS_FOR_HEAT_1, bonus: 'heatproduction'},
    {value: constants.TEMPERATURE_BONUS_FOR_HEAT_2, bonus: 'heatproduction'},
    {value: constants.TEMPERATURE_FOR_OCEAN_BONUS, bonus: 'ocean'},
  ],
  oxygen: [
    {value: constants.OXYGEN_LEVEL_FOR_TEMPERATURE_BONUS, bonus: 'temperature'},
  ],
  venus: STANDARD_VENUS_THRESHOLDS,
};

const AMAZONIS_PLANITIA: GlobalParameterTracks = {
  temperature: [
    {value: constants.TEMPERATURE_BONUS_FOR_HEAT_1, bonus: 'heatproduction'},
    {value: constants.TEMPERATURE_BONUS_FOR_HEAT_2, bonus: 'heatproduction'},
    {value: constants.TEMPERATURE_BONUS_FOR_PLANT, bonus: 'plant'},
    {value: constants.TEMPERATURE_FOR_OCEAN_BONUS, bonus: 'ocean'},
  ],
  oxygen: [
    {value: constants.OXYGEN_LEVEL_FOR_AMAZONIS_CARD_BONUS, bonus: 'drawcard'},
    {value: constants.OXYGEN_LEVEL_FOR_AMAZONIS_TEMPERATURE_BONUS, bonus: 'temperature'},
  ],
  venus: AMAZONIS_PLANITIA_VENUS_THRESHOLDS,
};

/**
 * The GIGA board prints the classic bonuses at the same values on its longer tracks, and adds a colony
 * at 24% Venus.
 */
const GIGA: GlobalParameterTracks = {
  ...STANDARD,
  venus: GIGA_VENUS_THRESHOLDS,
};

/**
 * The Legacy of Mars, Mission 1 (Mars): heat production at -24 and -20 °C (glaciers melt from 0 °C
 * instead of an ocean bonus), and a temperature step at 8% oxygen.
 */
const LEGACY_MARS: GlobalParameterTracks = {
  temperature: [
    {value: constants.TEMPERATURE_BONUS_FOR_HEAT_1, bonus: 'heatproduction'},
    {value: constants.TEMPERATURE_BONUS_FOR_HEAT_2, bonus: 'heatproduction'},
  ],
  oxygen: [
    {value: constants.OXYGEN_LEVEL_FOR_TEMPERATURE_BONUS, bonus: 'temperature'},
  ],
  venus: STANDARD_VENUS_THRESHOLDS,
};

/**
 * The Legacy of Mars, Mission 2 (Ganymede), read off the board: along the -150 to +2 °C track a card
 * at -130, heat production at -115 and -76, TR at -100 and -48, steel at -96 and -64, titanium at -42,
 * and 4 heat at -24 and -20. On the oxygen track heat production at 4% and a temperature step at 8%
 * and 12%.
 */
const LEGACY_GANYMEDE: GlobalParameterTracks = {
  temperature: [
    {value: -130, bonus: 'drawcard'},
    {value: -115, bonus: 'heatproduction'},
    {value: -100, bonus: 'tr'},
    {value: -96, bonus: 'steel'},
    {value: -76, bonus: 'heatproduction'},
    {value: -64, bonus: 'steel'},
    {value: -48, bonus: 'tr'},
    {value: -42, bonus: 'titanium'},
    {value: -24, bonus: 'heat4'},
    {value: -20, bonus: 'heat4'},
  ],
  oxygen: [
    {value: 4, bonus: 'heatproduction'},
    {value: 8, bonus: 'temperature'},
    {value: 12, bonus: 'temperature'},
  ],
  venus: STANDARD_VENUS_THRESHOLDS,
};

/** Venus Phase 2's 24-step Venus track (to 48%); see VENUS_PHASE_2_VENUS_THRESHOLDS. */
const VENUS_PHASE_2_VENUS: ReadonlyArray<GlobalParameterThreshold> = VENUS_PHASE_2_VENUS_THRESHOLDS;

/**
 * Returns the track bonuses for the map `boardName`. When `venusPhase2Track` is true, the Venus
 * Phase 2 Venus track replaces the map's own.
 */
export function getGlobalParameterTracks(boardName: BoardName, venusPhase2Track: boolean = false): GlobalParameterTracks {
  if (boardName === BoardName.GIGA) {
    return GIGA;
  }
  const tracks = boardName === BoardName.AMAZONIS_PLANITIA ? AMAZONIS_PLANITIA :
    boardName === BoardName.LEGACY_MARS ? LEGACY_MARS :
      boardName === BoardName.LEGACY_GANYMEDE ? LEGACY_GANYMEDE :
        STANDARD;
  return venusPhase2Track ? {...tracks, venus: VENUS_PHASE_2_VENUS} : tracks;
}

/** Grants the bonuses on the `type` track crossed when it rises from `from` to `to`. */
export function grantGlobalParameterTrackBonuses(
  player: IPlayer,
  type: keyof GlobalParameterTracks,
  from: number,
  to: number): void {
  const solar = player.game.phase === Phase.SOLAR;
  const thresholds = player.game.globalParameterTracks[type];
  for (const {value, bonus} of thresholds) {
    if (from >= value || to < value) {
      continue;
    }
    switch (bonus) {
    case 'drawcard':
      if (!solar) {
        player.drawCard();
      }
      break;
    case 'heatproduction':
      if (!solar) {
        player.production.add('heat', 1, {log: true});
      }
      break;
    case 'plant':
      if (!solar) {
        player.production.add('plants', 1, {log: true});
      }
      break;
    case 'colony':
      if (!solar) {
        player.game.defer(new BuildColony(player));
      }
      break;
    case 'ocean':
      player.game.defer(new PlaceOceanTile(player, {title: 'Select space for ocean from temperature increase'}));
      break;
    case 'temperature':
      player.game.increaseTemperature(player, 1);
      break;
    case 'tr':
      if (!solar) {
        player.increaseTerraformRating(1);
      }
      break;
    case 'steel':
      if (!solar) {
        player.stock.add(Resource.STEEL, 1, {log: true});
      }
      break;
    case 'titanium':
      if (!solar) {
        player.stock.add(Resource.TITANIUM, 1, {log: true});
      }
      break;
    case 'heat4':
      if (!solar) {
        player.stock.add(Resource.HEAT, 4, {log: true});
      }
      break;
    default:
      throw new Error('Unknown value: ' + bonus);
    }
  }
}
