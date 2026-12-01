import * as constants from '../constants';
import {GlobalParameterMaximums} from './GlobalParameterMaximums';

/**
 * The Legacy of Mars boards have tracks of their own (oxygen from 2% on Mars, 15 oceans, and later
 * very different scales), so a card requirement is read as a position along the track rather than
 * as a printed value: a card needing 5% oxygen needs the oxygen track 5/14 of the way along.
 *
 * These functions turn the board's value into the matching Tharsis value, which is then compared
 * with the requirement printed on the card. On every other board they return the value unchanged.
 */
export function oxygenInTharsisUnits(level: number, max: Readonly<GlobalParameterMaximums>): number {
  if (!max.scaledRequirements) {
    return level;
  }
  return (level - max.oxygenMin) / (max.oxygen - max.oxygenMin) * (constants.MAX_OXYGEN_LEVEL - constants.MIN_OXYGEN_LEVEL) + constants.MIN_OXYGEN_LEVEL;
}

/** See oxygenInTharsisUnits. */
export function temperatureInTharsisUnits(temperature: number, max: Readonly<GlobalParameterMaximums>): number {
  if (!max.scaledRequirements) {
    return temperature;
  }
  return (temperature - max.temperatureMin) / (max.temperature - max.temperatureMin) * (constants.MAX_TEMPERATURE - constants.MIN_TEMPERATURE) + constants.MIN_TEMPERATURE;
}

/** See oxygenInTharsisUnits. */
export function oceansInTharsisUnits(oceans: number, max: Readonly<GlobalParameterMaximums>): number {
  if (!max.scaledRequirements) {
    return oceans;
  }
  return oceans / max.oceans * constants.MAX_OCEAN_TILES;
}
