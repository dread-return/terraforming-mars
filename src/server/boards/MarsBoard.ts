import {CITY_TILES, OCEAN_UPGRADE_TILES, TileType} from '../../common/TileType';
import {SpaceType} from '../../common/boards/SpaceType';
import {CanAffordOptions, IPlayer} from '../IPlayer';
import {Board} from './Board';
import {Space} from './Space';
import {PlacementType} from './PlacementType';
import {AresHandler} from '../ares/AresHandler';
import {CardName} from '../../common/cards/CardName';
import {SpaceId} from '../../common/Types';
import {oneWayDifference} from '../../common/utils/utils';
import {Tile} from '../Tile';
import {SpaceBonus} from '../../common/boards/SpaceBonus';
import * as constants from '../../common/constants';
import {GlobalParameterMaximums, getGlobalParameterMaximums} from '../../common/boards/GlobalParameterMaximums';
import {BoardName} from '../../common/boards/BoardName';
import {EpicHooks} from '../cards/epic/EpicHooks';
import {canStackOn} from './stacking';

// Coordinate labels for the standard nine-row maps.
const MARS_A9 = {
  '03': 'A1',
  '04': 'A2',
  '05': 'A3',
  '06': 'A4',
  '07': 'A5',
  '08': 'B1',
  '09': 'B2',
  '10': 'B3',
  '11': 'B4',
  '12': 'B5',
  '13': 'B6',
  '14': 'C1',
  '15': 'C2',
  '16': 'C3',
  '17': 'C4',
  '18': 'C5',
  '19': 'C6',
  '20': 'C7',
  '21': 'D1',
  '22': 'D2',
  '23': 'D3',
  '24': 'D4',
  '25': 'D5',
  '26': 'D6',
  '27': 'D7',
  '28': 'D8',
  '29': 'E1',
  '30': 'E2',
  '31': 'E3',
  '32': 'E4',
  '33': 'E5',
  '34': 'E6',
  '35': 'E7',
  '36': 'E8',
  '37': 'E9',
  '38': 'F1',
  '39': 'F2',
  '40': 'F3',
  '41': 'F4',
  '42': 'F5',
  '43': 'F6',
  '44': 'F7',
  '45': 'F8',
  '46': 'G1',
  '47': 'G2',
  '48': 'G3',
  '49': 'G4',
  '50': 'G5',
  '51': 'G6',
  '52': 'G7',
  '53': 'H1',
  '54': 'H2',
  '55': 'H3',
  '56': 'H4',
  '57': 'H5',
  '58': 'H6',
  '59': 'J1',
  '60': 'J2',
  '61': 'J3',
  '62': 'J4',
  '63': 'J5',
} as const;

export class MarsBoard extends Board {
  public readonly A9: Readonly<Partial<Record<SpaceId, string>>> = MARS_A9;
  public readonly max: Readonly<GlobalParameterMaximums>;
  /** Card ocean requirements are multiplied by this (the GIGA board doubles them). */
  public readonly oceanRequirementMultiplier: number = 1;

  public constructor(
    spaces: ReadonlyArray<Space>,
    noctisCitySpaceId?: SpaceId | undefined,
    max: Readonly<GlobalParameterMaximums> = getGlobalParameterMaximums(BoardName.THARSIS)) {
    super(spaces, noctisCitySpaceId);
    this.max = max;
  }

  /**
   * The temperature at which this board's glaciers melt (the Legacy of Mars boards), or undefined when
   * the board has no glaciers. See Glaciers.ts.
   */
  public readonly meltTemperature: number | undefined = undefined;

  /**
   * True when the whole surface is ice (Legacy of Mars, Ganymede): melting turns any empty land
   * space into water, and placing an ocean melts a space instead. See Glaciers.ts.
   */
  public readonly meltsAnywhere: boolean = false;

  /**
   * True when the board has no ocean track or ocean areas but placing an ocean puts water on any
   * empty land space, with no TR (Legacy of Mars, Medea). See Glaciers.ts.
   */
  public readonly oceansOnLand: boolean = false;

  /** True when cities also score 1 VP for each adjacent ocean (Legacy of Mars, Proxima). */
  public readonly citiesScoreAdjacentOceans: boolean = false;

  /**
   * True when an ocean placed on `space` is always ice, whatever the temperature (Proxima's Frozen
   * Zone). It never melts: it only looks different. See Glaciers.placesFrozen.
   */
  public freezesOcean(_space: Space): boolean {
    return false;
  }

  /**
   * What the player pays for the extra ocean of the OCEAN space bonus (the bottom of Hellas). `space`
   * is the space with the bonus, for boards where it differs from space to space.
   */
  public oceanBonusCost(_space?: Space): number {
    return constants.HELLAS_BONUS_OCEAN_COST;
  }

  /**
   * Venus Phase 2: the Venus map. Cities on it count as cities in space (off Mars).
   * Set by the game when the Venus map is in play.
   */
  public venusMap?: Board;

  private static isOnVenusMap(space: Space): boolean {
    return space.id.startsWith('v');
  }

  public getCitiesOffMars(player?: IPlayer): Array<Space> {
    return this.getCities(player).filter((space) => space.spaceType === SpaceType.COLONY || MarsBoard.isOnVenusMap(space));
  }

  public getCitiesOnMars(player?: IPlayer): Array<Space> {
    return this.getCities(player).filter((space) => space.spaceType !== SpaceType.COLONY && !MarsBoard.isOnVenusMap(space));
  }

  /** Cities on the Venus map have no neighbours on Mars. */
  public override getAdjacentSpaces(space: Space): ReadonlyArray<Space> {
    if (MarsBoard.isOnVenusMap(space)) {
      return [];
    }
    if (space.spaceType === SpaceType.COLONY) {
      // An off-world greenery (Flying Garden, Space Solarium) is next to the off-world city space it was placed by.
      const linked = space.tile?.nextTo;
      return this.spaces.filter((s) => s.spaceType === SpaceType.COLONY && (s.id === linked || s.tile?.nextTo === space.id));
    }
    return super.getAdjacentSpaces(space);
  }

  public getCities(player?: IPlayer): Array<Space> {
    let cities = [...this.spaces.filter(Board.isCitySpace), ...(this.venusMap?.spaces.filter(Board.isCitySpace) ?? [])];
    if (player !== undefined) {
      cities = cities.filter(Board.ownedBy(player));
    }
    return cities;
  }

  public getGreeneries(player?: IPlayer): Array<Space> {
    let greeneries = this.spaces.filter((space) => Board.isGreenerySpace(space));
    if (player !== undefined) {
      greeneries = greeneries.filter(Board.ownedBy(player));
    }
    return greeneries;
  }

  /**
   * Returns the spaces of `type` whose placement costs `player` can afford.
   */
  public getAvailableSpacesForType(player: IPlayer, type: PlacementType, canAffordOptions?: CanAffordOptions | undefined): ReadonlyArray<Space> {
    // Some methods this relies on don't use canAffordOptions, so they do the extra test individually.
    // Don't apply this to all calls below, because for most it duplicates effort.
    const affordable = (spaces: ReadonlyArray<Space>) => {
      return spaces.filter((space) => {
        return this.canAfford(player, space, canAffordOptions);
      });
    };

    switch (type) {
    case 'land': return this.getAvailableSpacesOnLand(player, canAffordOptions);
    case 'ocean': return affordable(this.getAvailableSpacesForOcean(player));
    case 'greenery': return this.getAvailableSpacesForGreenery(player, canAffordOptions);
    case 'city': return this.getAvailableSpacesForCity(player, canAffordOptions);
    case 'away-from-cities': return this.getSpacesAwayFromCities(player, canAffordOptions);
    case 'isolated': return this.getAvailableIsolatedSpaces(player, canAffordOptions);
    case 'volcanic': return this.getAvailableVolcanicSpaces(player, canAffordOptions);
    // Only a plain ocean (or glacier) can be built on, and only once (Board.canStackOn).
    case 'upgradeable-ocean': return affordable(this.getOceanSpaces({upgradedOceans: false}).filter((s) => canStackOn(s)));
    case 'upgradeable-ocean-new-holland': {
      const oceanSpaces = affordable(this.getOceanSpaces({upgradedOceans: false}).filter((s) => canStackOn(s)));
      const filtered = this.getAvailableSpacesForCity(player, undefined, oceanSpaces);
      return filtered;
    }
    default: throw new Error('unknown type ' + type);
    }
  }

  /*
   * Returns spaces on the board with ocean tiles.
   *
   * The default condition is to return those oceans used to count toward the global parameter, so
   * upgraded oceans are included, but Wetlands is not. That's why the boolean values have different defaults.
   */
  public getOceanSpaces(include?: {upgradedOceans?: boolean, wetlands?: boolean}): ReadonlyArray<Space> {
    const spaces = this.spaces.filter((space) => {
      if (!Board.isOceanSpace(space)) {
        return false;
      }
      if (space.tile?.tileType === undefined) {
        return false;
      }

      const tileType = space.tile.tileType;
      if (OCEAN_UPGRADE_TILES.has(tileType)) {
        return include?.upgradedOceans ?? true;
      }
      if (tileType === TileType.WETLANDS) {
        return include?.wetlands ?? false;
      }
      return true;
    });
    return spaces;
  }

  public getAvailableSpacesForCity(player: IPlayer, canAffordOptions?: CanAffordOptions, spaces?: ReadonlyArray<Space>): ReadonlyArray<Space> {
    // Epic Corporations: Soviet Mars's "next to your tiles if possible" applies after the city rules.
    return EpicHooks.sovietAdjacency(player, this, this.citySpaces(player, canAffordOptions, spaces));
  }

  private citySpaces(player: IPlayer, canAffordOptions?: CanAffordOptions, spaces?: ReadonlyArray<Space>): ReadonlyArray<Space> {
    const spacesOnLand = spaces ?? super.getAvailableSpacesOnLand(player, canAffordOptions);
    // Gordon CEO can ignore placement restrictions for Cities+Greenery
    // Epic Corporations: New Grounds and Cosmos Casinos too.
    if (player.tableau.has(CardName.GORDON) || EpicHooks.ignoresCityPlacement(player)) {
      return spacesOnLand;
    }
    // Kingdom of Tauraro can place cities next to cities, but also must place them
    // next to tiles they own or have an excavation marker, if possible.
    if (player.tableau.has(CardName.KINGDOM_OF_TAURARO)) {
      const spacesNextToMySpaces = spacesOnLand.filter(
        (space) => this.getAdjacentSpaces(space).some(
          (adj) => (adj.tile !== undefined && adj.player === player || adj.excavator?.id === player.id)));

      return (spacesNextToMySpaces.length > 0) ? spacesNextToMySpaces : spacesOnLand;
    }
    // Epic Corporations: S2A Modular's cities may go next to its own cities, but not anyone else's.
    if (EpicHooks.citiesNextToOwnCities(player)) {
      return spacesOnLand.filter(
        (space) => this.getAdjacentSpaces(space).every((adj) => !Board.isCitySpace(adj) || adj.player === player));
    }
    // A city cannot be adjacent to another city
    const available = spacesOnLand.filter(
      (space) => this.getAdjacentSpaces(space).some((adjacentSpace) => Board.isCitySpace(adjacentSpace)) === false,
    );
    // Sedimentary Rocks (Rob Antilles): a city may go on a Sediment tile, ignoring placement rules.
    if (spaces === undefined) {
      const sediments = this.spaces.filter((space) => space.tile?.tileType === TileType.SEDIMENT && space.cube === undefined);
      // Epic Corporations (Atlantis, Bolson Construction): cities on ocean tiles, not next to another city.
      const oceans = EpicHooks.citiesOnOceans(player) ?
        EpicHooks.plainOceans(this.spaces).filter((space) => !this.getAdjacentSpaces(space).some((adj) => Board.isCitySpace(adj))) :
        [];
      return [...available, ...sediments, ...oceans];
    }
    return available;
  }

  /**
   * Returns true when the player can cover -1 energy production cost via
   * an available city space that carries an ENERGY_PRODUCTION bonus.
   */
  public static hasEnergyCoverage(player: IPlayer, spaces: ReadonlyArray<Space>): boolean {
    return player.production.energy >= 1 ||
      spaces.some((s) => s.bonus.includes(SpaceBonus.ENERGY_PRODUCTION));
  }

  /**
   * When a player has 0 energy production (relying on a placement bonus to cover
   * the -1 cost), constrain city placement to only energy-production spaces.
   * Otherwise returns the full set unchanged.
   */
  public static filterForEnergy(player: IPlayer, spaces: ReadonlyArray<Space>): ReadonlyArray<Space> {
    if (player.production.energy > 0) {
      return spaces;
    }
    return spaces.filter((s) => s.bonus.includes(SpaceBonus.ENERGY_PRODUCTION));
  }

  public getSpacesAwayFromCities(player: IPlayer, canAffordOptions?: CanAffordOptions): ReadonlyArray<Space> {
    const spacesOnLand = super.getAvailableSpacesOnLand(player, canAffordOptions);

    return EpicHooks.sovietAdjacency(player, this, spacesOnLand.filter(
      (space) => this.getAdjacentSpaces(space).some((adjacentSpace) => Board.isCitySpace(adjacentSpace)) === false,
    ));
  }

  public filterSpacesAroundRedCity(spaces: ReadonlyArray<Space>): ReadonlyArray<Space> {
    const redCity = this.getSpaceByTileCard(CardName.RED_CITY);
    if (redCity === undefined) {
      return spaces;
    }
    const adjacentSpaces = this.getAdjacentSpaces(redCity);
    return oneWayDifference(spaces, adjacentSpaces);
  }

  public getAvailableSpacesForGreenery(player: IPlayer, canAffordOptions?: CanAffordOptions): ReadonlyArray<Space> {
    // Epic Corporations: Soviet Mars's "next to your tiles if possible" applies after the greenery rules.
    return EpicHooks.sovietAdjacency(player, this, this.greenerySpaces(player, canAffordOptions));
  }

  private greenerySpaces(player: IPlayer, canAffordOptions?: CanAffordOptions): ReadonlyArray<Space> {
    if (!EpicHooks.greeneriesOnOceans(player)) {
      return this.getAvailableLandSpacesForGreenery(player, canAffordOptions);
    }
    // Epic Corporations (Babylonia): a greenery may also go on a plain ocean tile. The normal rule still applies to
    // land and oceans together: "If possible, greenery tiles must be placed next to another tile that you own. If you
    // have no available area next to your tiles, or if you have no tile at all, you may place the greenery tile on
    // any available area."
    const oceans = this.filterSpacesAroundRedCity(EpicHooks.plainOceans(this.spaces));
    if (player.tableau.has(CardName.GORDON) || EpicHooks.ignoresGreeneryPlacement(player)) {
      return [...super.getAvailableSpacesOnLand(player, canAffordOptions), ...oceans];
    }
    const all = [...this.filterSpacesAroundRedCity(super.getAvailableSpacesOnLand(player, canAffordOptions)), ...oceans];
    const nextToMine = all.filter((space) => this.getAdjacentSpaces(space).some((adj) =>
      MarsBoard.hasRealTile(adj) && (adj.player === player || (Board.isOceanSpace(adj) && player.tableau.has(CardName.PLANET_WAVE)))));
    return nextToMine.length > 0 ? nextToMine : all;
  }

  private getAvailableLandSpacesForGreenery(player: IPlayer, canAffordOptions?: CanAffordOptions): ReadonlyArray<Space> {
    let availableLandSpaces = super.getAvailableSpacesOnLand(player, canAffordOptions);
    // Gordon CEO can ignore placement restrictions for Cities+Greenery
    // Epic Corporations: New Grounds too.
    if (player.tableau.has(CardName.GORDON) || EpicHooks.ignoresGreeneryPlacement(player)) {
      return availableLandSpaces;
    }
    // Spaces next to Red City are always unavailable for Greeneries.
    availableLandSpaces = this.filterSpacesAroundRedCity(availableLandSpaces);

    // player can place a greenery in an available land space that is next
    // to a tile the player already owns.
    const spacesForGreenery = availableLandSpaces.filter((space) => {
      return this.getAdjacentSpaces(space).some((adj) => {
        // Epic Corporations: Planet Wave treats oceans as its own tiles for placement.
        return MarsBoard.hasRealTile(adj) && (adj.player === player || (Board.isOceanSpace(adj) && player.tableau.has(CardName.PLANET_WAVE)));
      });
    });

    // Spaces next to tiles you own
    if (spacesForGreenery.length > 0) {
      // Epic Corporations: Oasis may also place greeneries next to no other tile.
      if (player.tableau.has(CardName.OASIS)) {
        const isolated = availableLandSpaces.filter((space) =>
          !spacesForGreenery.includes(space) && !this.getAdjacentSpaces(space).some((adj) => MarsBoard.hasRealTile(adj)));
        return [...spacesForGreenery, ...isolated];
      }
      return spacesForGreenery;
    }
    // Place anywhere if no space owned
    return availableLandSpaces;
  }

  public override getAvailableSpacesOnLand(player: IPlayer, canAffordOptions?: CanAffordOptions, subjectToHazardAdjacency: boolean = true): ReadonlyArray<Space> {
    // Epic Corporations: Soviet Mars places its tiles next to its own when it can (free-choice land placements).
    return EpicHooks.sovietAdjacency(player, this, super.getAvailableSpacesOnLand(player, canAffordOptions, subjectToHazardAdjacency));
  }

  public getAvailableSpacesForOcean(player: IPlayer): ReadonlyArray<Space> {
    // Legacy of Mars, Ganymede and Medea: no ocean areas; an ocean goes on any empty land space.
    if (this.meltsAnywhere || this.oceansOnLand) {
      return super.getAvailableSpacesOnLand(player, undefined, false);
    }
    const spaces = this.getSpaces(SpaceType.OCEAN)
      .filter((space) => space.tile === undefined && (space.player === undefined || space.player === player));
    // Epic Corporations: Aquatix may place oceans on land too, except next to 2 or more cities.
    if (EpicHooks.oceansOnLand(player)) {
      // Oceans aren't subject to Ares hazard adjacency costs.
      const land = super.getAvailableSpacesOnLand(player, undefined, false)
        .filter((space) => this.getAdjacentSpaces(space).filter((adj) => Board.isCitySpace(adj)).length < 2);
      return EpicHooks.sovietAdjacency(player, this, [...spaces, ...land]);
    }
    return EpicHooks.sovietAdjacency(player, this, spaces);
  }

  /**
   * Returns the M€ `player` will gain from placing an ocean tile on `space`: adjacent oceans
   * and underground resources.
   *
   * Does not include Ares adjacency bonuses.
   */
  public megacreditsFromOceanPlacement(player: IPlayer, space: Space): number {
    let megacredits = this.getAdjacentSpaces(space).filter(Board.isOceanSpace).length * player.oceanBonus;
    if (space.undergroundResources === 'place6mc') {
      megacredits += 6;
    }
    return megacredits;
  }

  /**
   * Returns true when the player can afford the M€ (and Reds TR tax) that each of the
   * space's placement bonuses will charge.
   *
   * Used by cards that hand the player a non-tile-placement choice of space and then call
   * `grantSpaceBonuses` (Mars Nomads, Gagarin Mobile Base, Survey Mission). Without this
   * filter, picking e.g. the Hellas ocean space without 6 M€ leaves the player stuck on
   * the ocean-bonus prompt because `SelectPaymentDeferred` throws. See #7218.
   *
   * Tile placement itself goes through `Board.canAfford`/`spaceCosts` and is unaffected.
   */
  public static canAffordPlacementBonuses(player: IPlayer, space: Space): boolean {
    const game = player.game;
    if (space.bonus.includes(SpaceBonus.OCEAN) && game.canAddOcean()) {
      if (!player.canAfford({cost: game.board.oceanBonusCost(space), tr: {oceans: 1}})) {
        return false;
      }
    }
    if (space.bonus.includes(SpaceBonus.TEMPERATURE) && game.getTemperature() < game.max.temperature) {
      if (!player.canAfford({cost: constants.VASTITAS_BOREALIS_NOVA_BONUS_TEMPERATURE_COST, tr: {temperature: 1}})) {
        return false;
      }
    }
    if (space.bonus.includes(SpaceBonus.COLONY)) {
      if (!player.canAfford({cost: constants.TERRA_CIMMERIA_COLONY_COST})) {
        return false;
      }
    }
    return true;
  }

  public getAvailableIsolatedSpaces(player: IPlayer, canAffordOptions?: CanAffordOptions): ReadonlyArray<Space> {
    return super.getAvailableSpacesOnLand(player, canAffordOptions)
      .filter((space: Space) => this.getAdjacentSpaces(space).every((adjacent) => adjacent.tile === undefined));
  }

  public getAvailableVolcanicSpaces(player: IPlayer, canAffordOptions?: CanAffordOptions): ReadonlyArray<Space> {
    // Fixed kinds of area (volcanic, isolated) aren't subject to Soviet Mars's adjacency rule.
    const spaces = super.getAvailableSpacesOnLand(player, canAffordOptions);
    if (this.volcanicSpaceIds.length > 0) {
      return spaces.filter((space) => space.volcanic === true);
    }
    return spaces;
  }

  /**
   * Almost the same as getAvailableSpacesOnLand, but doesn't apply to any player.
   */
  public getNonReservedLandSpaces(): ReadonlyArray<Space> {
    return this.spaces.filter((space) => {
      if (space.id === this.noctisCitySpaceId) {
        return false;
      }
      return (space.spaceType === SpaceType.LAND || space.spaceType === SpaceType.COVE || space.spaceType === SpaceType.DEFLECTION_ZONE) &&
        (space.tile === undefined || AresHandler.hasHazardTile(space)) &&
        space.cube === undefined &&
        space.player === undefined;
    });
  }

  // Returns true if |newTile| can cover go on |space|, particularly if |space| already has a tile.
  public static canCover(space: Space, newTile: Tile): boolean {
    // A neutral player cube reserves its space for the rest of the game.
    if (space.cube !== undefined) {
      return false;
    }

    if (space.tile === undefined) {
      return true;
    }

    // A hazard protected by the Desperate Measures action can't be covered.
    if (AresHandler.hasHazardTile(space) && space.tile.protectedHazard !== true) {
      return true;
    }
    if (space.tile.tileType === TileType.OCEAN && OCEAN_UPGRADE_TILES.has(newTile.tileType)) {
      return true;
    }
    // Rob Antilles tiles that go on top of an existing tile.
    if (space.tile.tileType === TileType.GREENERY && (newTile.tileType === TileType.SUBURBS || newTile.tileType === TileType.INVAK_CITY || newTile.tileType === TileType.EVACUATION_ZONE || newTile.tileType === TileType.MENAGERIE)) {
      return true;
    }
    if (space.tile.tileType === TileType.CITY && (newTile.tileType === TileType.METROPOLIS || newTile.tileType === TileType.PARADISE_CITY)) {
      return true;
    }
    if (space.tile.tileType === TileType.SEDIMENT && CITY_TILES.has(newTile.tileType)) {
      return true;
    }
    return false;
  }
}
