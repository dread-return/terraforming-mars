import {IPlayer} from '../IPlayer';
import {SelectSpace} from '../inputs/SelectSpace';
import {EpicHooks} from '../cards/epic/EpicHooks';
import {DeferredAction} from './DeferredAction';
import {Priority} from './Priority';
import {Glaciers} from '../boards/Glaciers';
import {PlacementType} from '../boards/PlacementType';
import {Space} from '../boards/Space';
import {CardName} from '../../common/cards/CardName';
import {Message} from '../../common/logs/Message';

type Options = {
  title?: string | Message,
  on?: PlacementType,
  spaces?: ReadonlyArray<Space>,
  /** For Icy Impactors */
  creditedPlayer?: IPlayer,
};

export class PlaceOceanTile extends DeferredAction<Space | undefined> {
  private creditedPlayer: IPlayer;
  constructor(
    player: IPlayer,
    private options: Options = {}) {
    super(player, Priority.PLACE_OCEAN_TILE);
    this.creditedPlayer = this.options.creditedPlayer ?? this.player;
  }

  public execute() {
    // Legacy of Mars, Ganymede: no oceans to place; melting a space of ice takes their place.
    if (this.player.game.board.meltsAnywhere) {
      const melt = Glaciers.selectMelt(this.player, 'Select a space of ice to melt into water (instead of placing an ocean)',
        (space) => this.player.defer(this.cb(space)));
      if (melt === undefined) {
        this.player.defer(this.cb(undefined));
      }
      return melt;
    }
    // Epic Corporations: Aquarin Ent. may keep placing oceans after the maximum.
    const pastMax = !this.player.game.canAddOcean() && EpicHooks.oceansPastMax(this.creditedPlayer) &&
      this.player.game.board.getAvailableSpacesForOcean(this.player).length > 0;
    if (!this.player.game.canAddOcean() && !pastMax) {
      const whales = this.creditedPlayer.tableau.get(CardName.WHALES);
      if (whales !== undefined) {
        this.player.addResourceTo(whales, {qty: 1, log: true});
      }
      // Blue Mars (Ides of Mars): raise TR instead of placing an ocean.
      if (this.creditedPlayer.tableau.has(CardName.BLUE_MARS)) {
        this.creditedPlayer.increaseTerraformRating(1, {log: true});
      }
      const input = this.cb(undefined);
      this.player?.defer(input);
      return undefined;
    }

    let title = this.options.title ?? this.getTitle('ocean');
    let availableSpaces: ReadonlyArray<Space> = [];
    if (this.options.spaces !== undefined) {
      availableSpaces = this.options.spaces;
    } else {
      const on = this.options?.on || 'ocean';
      // Oceans aren't subject to Ares hazard adjacency costs.
      availableSpaces = on === 'land' ?
        this.player.game.board.getAvailableSpacesOnLand(this.player, undefined, false) :
        this.player.game.board.getAvailableSpacesForType(this.player, on);
      title = this.options?.title ?? this.getTitle(on);
    }

    return new SelectSpace(title, availableSpaces)
      .andThen((space) => {
        this.creditedPlayer.game.addOcean(this.creditedPlayer, space);
        this.creditedPlayer.defer(this.cb(space));
        return undefined;
      });
  }

  private getTitle(type: PlacementType) {
    switch (type) {
    case 'ocean': return 'Select space for ocean tile';
    case 'land': return 'Select a land space to place an ocean tile';
    // case '': return 'Select space reserved for ocean to place greenery tile';
    default: throw new Error('unhandled type; ' + type);
    }
  }
}
