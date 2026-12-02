import {GlobalParameterMaximums} from './GlobalParameterMaximums';

/**
 * The temperature track as a list of values. Most boards step evenly from temperatureMin to
 * temperature; Ganymede (Legacy of Mars) lists its uneven values. Use these instead of
 * temperatureStep arithmetic wherever the track might be uneven.
 */
export function temperatureValues(max: Readonly<GlobalParameterMaximums>): ReadonlyArray<number> {
  if (max.temperatureValues !== undefined) {
    return max.temperatureValues;
  }
  const values: Array<number> = [];
  for (let v = max.temperatureMin; v <= max.temperature + 1e-9; v += max.temperatureStep) {
    values.push(Math.round(v * 100) / 100);
  }
  return values;
}

/** The step index of `temperature` (0 at the start of the track). Off-track values round down. */
export function temperatureIndex(max: Readonly<GlobalParameterMaximums>, temperature: number): number {
  const values = temperatureValues(max);
  let index = 0;
  for (let i = 0; i < values.length; i++) {
    if (values[i] <= temperature + 1e-9) {
      index = i;
    }
  }
  return index;
}

/** The temperature `steps` steps from `temperature` (negative to go down), kept on the track. */
export function temperatureAfterSteps(max: Readonly<GlobalParameterMaximums>, temperature: number, steps: number): number {
  const values = temperatureValues(max);
  const index = Math.max(0, Math.min(values.length - 1, temperatureIndex(max, temperature) + steps));
  return values[index];
}

/** How many steps the temperature can still rise. */
export function temperatureStepsLeft(max: Readonly<GlobalParameterMaximums>, temperature: number): number {
  return temperatureValues(max).length - 1 - temperatureIndex(max, temperature);
}
