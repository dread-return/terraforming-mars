import {IPlayer} from '../IPlayer';
import {SelectSpace} from '../inputs/SelectSpace';
import {ExtendedGlobalParameters} from '../variants/ExtendedGlobalParameters';
import {message} from '../logs/MessageBuilder';
import {DeferredAction} from './DeferredAction';
import {Priority} from './Priority';
import {Glaciers} from '../boards/Glaciers';
import {PlacementType} from '../boards/PlacementType';
import {Space} from '../boards/Space';
import {CardName} from '../../common/cards/CardName';
import {Message} from '../../common/logs/Message';
import {Crises} from '../turmoil/crises/Crises';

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
    // Crises (Global Cooling): no ocean tiles.
    if (Crises.skipTile(this.creditedPlayer, ['ocean'])) {
      this.player.defer(this.cb(undefined));
      return undefined;
    }
    // Legacy of Mars, Ganymede and Medea: no ocean track; the ocean's substitute goes on any empty
    // land space (Game.addOcean handles it).
    if (Glaciers.replacesOceans(this.player.game)) {
      const game = this.player.game;
      const spaces = this.options.spaces ?? game.board.getAvailableSpacesForOcean(this.player);
      if (spaces.length === 0) {
        this.player.defer(this.cb(undefined));
        return undefined;
      }
      const title = this.options.title ?? (game.board.meltsAnywhere ?
        'Select a space of ice to melt into water (instead of placing an ocean)' :
        'Select a land space for the ocean (no TR on this board)');
      return new SelectSpace(title, spaces).andThen((space) => {
        this.creditedPlayer.game.addOcean(this.creditedPlayer, space);
        this.creditedPlayer.defer(this.cb(space));
        return undefined;
      });
    }
    // The ocean track is full: Whales and Blue Mars trigger, and the ocean is usually lost. With the
    // Extended global parameters option (or Aquarin Ent.) it still goes on the board, with no TR.
    const extra = !this.player.game.canAddOcean();
    if (extra) {
      const whales = this.creditedPlayer.tableau.get(CardName.WHALES);
      if (whales !== undefined) {
        this.player.addResourceTo(whales, {qty: 1, log: true});
      }
      // Blue Mars (Ides of Mars): raise TR instead of placing an ocean.
      if (this.creditedPlayer.tableau.has(CardName.BLUE_MARS)) {
        this.creditedPlayer.increaseTerraformRating(1, {log: true});
        this.player.defer(this.cb(undefined));
        return undefined;
      }
      if (!ExtendedGlobalParameters.oceansPastMax(this.creditedPlayer)) {
        this.player.defer(this.cb(undefined));
        return undefined;
      }
    }

    let title = this.options.title ?? this.getTitle('ocean');
    let availableSpaces: ReadonlyArray<Space> = [];
    if (this.options.spaces !== undefined) {
      availableSpaces = this.options.spaces;
    } else {
      const on = this.options?.on || 'ocean';
      availableSpaces = this.getAvailableSpaces(on);
      title = this.options?.title ?? this.getTitle(on);
    }
    if (extra) {
      if (availableSpaces.length === 0) {
        this.player.defer(this.cb(undefined));
        return undefined;
      }
      // Say so in the prompt, so nobody expects TR from it.
      if (typeof title === 'string') {
        const plain = title;
        title = message('${0} (extra ocean: the required oceans are all on the board, so no TR)', (b) => b.string(plain));
      }
    }

    return new SelectSpace(title, availableSpaces)
      .andThen((space) => {
        this.creditedPlayer.game.addOcean(this.creditedPlayer, space);
        this.creditedPlayer.defer(this.cb(space));
        return undefined;
      });
  }

  // Returns the spaces where an ocean may be placed on `on`.
  private getAvailableSpaces(on: PlacementType) {
    const board = this.player.game.board;
    switch (on) {
    case 'land': return board.getAvailableSpacesOnLand(this.player, undefined, false);
    // Plain oceans pay no Ares adjacency or hazard costs, so skip the affordability filter
    // `getAvailableSpacesForType` applies.
    case 'ocean': return board.getAvailableSpacesForOcean(this.player);
    default: return board.getAvailableSpacesForType(this.player, on);
    }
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
