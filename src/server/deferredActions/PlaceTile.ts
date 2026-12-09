import {IPlayer} from '../IPlayer';
import {SelectSpace} from '../inputs/SelectSpace';
import {Space} from '../boards/Space';
import {DeferredAction} from './DeferredAction';
import {Priority} from './Priority';
import {PlacementType} from '../boards/PlacementType';
import {Tile} from '../Tile';
import {AdjacencyBonus} from '../ares/AdjacencyBonus';
import {Message} from '../../common/logs/Message';
import {Crises} from '../turmoil/crises/Crises';

export class PlaceTile extends DeferredAction<Space> {
  constructor(
    player: IPlayer,
    private options: {
      tile: Tile,
      on: PlacementType | (() => ReadonlyArray<Space>),
      title: string | Message,
      adjacencyBonus?: AdjacencyBonus;
    }) {
    super(player, Priority.DEFAULT);
  }

  public execute() {
    // Crises: a banned kind of tile (a city, greenery or ocean tile) is not placed.
    if (Crises.skipTile(this.player, Crises.marsTileKinds(this.options.tile))) {
      return undefined;
    }
    const game = this.player.game;
    const on = this.options.on;
    const availableSpaces =
      typeof on === 'string' ?
        game.board.getAvailableSpacesForType(this.player, on) :
        on();
    const title = this.options?.title;

    return new SelectSpace(title, availableSpaces)
      .andThen((space: Space) => {
        const tile: Tile = {...this.options.tile};
        if (this.options.on === 'upgradeable-ocean' || this.options.on === 'upgradeable-ocean-new-holland') {
          tile.covers = space.tile;
        }
        game.addTile(this.player, space, tile);
        space.adjacency = this.options.adjacencyBonus;
        this.cb(space);
        return undefined;
      });
  }
}
