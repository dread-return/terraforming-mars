import {ActiveCorporationCard} from '../corporation/CorporationCard';
import {ICorporationCard} from '../corporation/ICorporationCard';
import {CardName} from '../../../common/cards/CardName';
import {Tag} from '../../../common/cards/Tag';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {IPlayer} from '../../IPlayer';
import {Space} from '../../boards/Space';
import {SpaceType} from '../../../common/boards/SpaceType';
import {CITY_TILES, GREENERY_TILES, HAZARD_TILES, OCEAN_TILES} from '../../../common/TileType';
import {SelectSpace} from '../../inputs/SelectSpace';
import {FrenchOpen} from './FrenchOpen';

export class Desertron extends ActiveCorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.DESERTRON,
      tags: [Tag.BUILDING],
      startingMegaCredits: 42,
      initialActionText: 'Draw a card that places a tile other than an ocean',
      behavior: {
        production: {energy: 1},
      },
      action: {},

      metadata: {
        cardNumber: 'FOC1',
        description: 'You start with 42 M€ and 1 energy production. As your first action, reveal cards until you reveal one that places a tile other than an ocean, and take it.',
        renderData: CardRenderer.builder((b) => {
          b.br.br;
          b.megacredits(42).production((pb) => pb.energy(1)).cards(1).asterix();
          b.corpBox('action', (ce) => {
            ce.vSpace(Size.MEDIUM);
            ce.action('Move one of your tiles to an empty, unreserved area next to it, following the placement rules. Collect that area\'s placement bonuses.', (eb) => {
              eb.emptyTile('normal', {size: Size.SMALL}).startAction.text('move').emptyTile('normal', {size: Size.SMALL}).asterix();
            });
          });
        }),
      },
    });
  }

  public override initialAction(player: IPlayer) {
    player.drawCard(1, {include: (card) => FrenchOpen.placesNonOceanTile(card)});
    return undefined;
  }

  /** Spaces this tile may move to: next to it, empty, unreserved land, following its placement rules. */
  public static targets(player: IPlayer, space: Space): Array<Space> {
    const board = player.game.board;
    const tile = space.tile;
    if (tile === undefined) {
      return [];
    }
    const owner = space.player;
    // Take the tile off the board while checking, so it doesn't count against its own placement rules.
    space.tile = undefined;
    space.player = undefined;
    try {
      let allowed: ReadonlyArray<Space>;
      if (CITY_TILES.has(tile.tileType)) {
        allowed = board.getAvailableSpacesForCity(player);
      } else if (GREENERY_TILES.has(tile.tileType)) {
        allowed = board.getAvailableSpacesForGreenery(player);
      } else {
        allowed = board.getAvailableSpacesOnLand(player);
      }
      const adjacent = new Set(board.getAdjacentSpaces(space).map((s) => s.id));
      return allowed.filter((s) => adjacent.has(s.id) && s.spaceType === SpaceType.LAND);
    } finally {
      space.tile = tile;
      space.player = owner;
    }
  }

  /** Your tiles on Mars that can move somewhere. */
  public static movable(player: IPlayer): Array<Space> {
    return player.game.board.spaces.filter((space) =>
      space.spaceType === SpaceType.LAND &&
      space.tile !== undefined &&
      space.player?.id === player.id &&
      !OCEAN_TILES.has(space.tile.tileType) &&
      !HAZARD_TILES.has(space.tile.tileType) &&
      Desertron.targets(player, space).length > 0);
  }

  public override bespokeCanAct(player: IPlayer) {
    return Desertron.movable(player).length > 0;
  }

  public override bespokeAction(player: IPlayer) {
    const game = player.game;
    return new SelectSpace('Desertron: select one of your tiles to move', Desertron.movable(player)).andThen((from) => {
      return new SelectSpace('Desertron: select where to move it', Desertron.targets(player, from)).andThen((to) => {
        const tile = from.tile;
        if (tile === undefined) {
          return undefined;
        }
        game.removeTile(from.id);
        game.simpleAddTile(player, to, tile);
        game.log('${0} moved a tile from ${1} to ${2}', (b) => b.player(player).string(from.id).string(to.id));
        game.grantPlacementBonuses(player, to);
        game.grantNeighborBonuses(player, to);
        return undefined;
      });
    });
  }
}

