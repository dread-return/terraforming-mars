import {Card} from '../Card';
import {CardName} from '../../../common/cards/CardName';
import {SelectSpace} from '../../inputs/SelectSpace';
import {Space} from '../../boards/Space';
import {CanAffordOptions, IPlayer} from '../../IPlayer';
import {TileType} from '../../../common/TileType';
import {CardType} from '../../../common/cards/CardType';
import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {CardRenderer} from '../render/CardRenderer';
import {Board} from '../../boards/Board';
import {Size} from '../../../common/cards/render/Size';
import {message} from '../../logs/MessageBuilder';
import {digit} from '../Options';

export class Wetlands extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.AUTOMATED,
      name: CardName.WETLANDS,
      tags: [Tag.PLANT, Tag.MARS],
      cost: 20,
      tr: {oxygen: 1, tr: 1},
      requirements: {oceans: 2},
      reserveUnits: {plants: 4},
      victoryPoints: 1,

      metadata: {
        cardNumber: 'Pf03',
        renderData: CardRenderer.builder((b) => {
          b.plants(-4, {digit}).plus().tile(TileType.WETLANDS, false, false).asterix();
          b.oxygen(1, {size: Size.SMALL}).tr(1, {size: Size.SMALL});
          b.br;
          b.text('(Requires 2 ocean tiles. Lose 4 plants. Place this tile on an UNRESERVED SPACE ' +
            'ADJACENT TO AT LEAST 2 OCEANS. Raise oxygen 1 step. Gain 1 TR.)', {size: Size.TINY, isBold: false});
          b.br;
          b.text('(Effect: Wetlands counts as a greenery tile and an ocean tile, except it can\'t be covered and is not one of the 9 oceans required to end the game.)', {size: Size.TINY, isBold: false});
        }),
      },
    });
  }

  public availableSpaces(player: IPlayer, canAffordOptions?: CanAffordOptions) {
    const board = player.game.board;
    const adjacentOceans: (space: Space) => number = (space) => {
      const adjacentSpaces = board.getAdjacentSpaces(space);
      return adjacentSpaces.filter(Board.isOceanSpace).length;
    };

    const redCity = board.getSpaceByTileCard(CardName.RED_CITY);
    const spacesNextToRedCity = redCity ?
      board.getAdjacentSpaces(redCity) :
      [];
    return board.getAvailableSpacesOnLand(player, canAffordOptions)
      .filter((space) => adjacentOceans(space) >= 2)
      .filter((space) => !spacesNextToRedCity.includes(space));
  }

  public override bespokeCanPlay(player: IPlayer, canAffordOptions: CanAffordOptions) {
    return this.availableSpaces(player, canAffordOptions).length > 0;
  }

  public override bespokePlay(player: IPlayer) {
    return this.selectSpace(player, this.availableSpaces(player));
  }

  /**
   * Where the tile goes. The choice is offered when the card is played but answered later, after the card's other
   * effects; if something else built on the chosen space meanwhile (seen on the GIGA board), ask again with the spaces
   * still free rather than fail.
   */
  private selectSpace(player: IPlayer, spaces: ReadonlyArray<Space>): SelectSpace {
    return new SelectSpace(
      message('Select space for ${0}', (b) => b.card(this)),
      spaces)
      .andThen((space) => {
        const tile = {
          tileType: TileType.WETLANDS,
          card: this.name,
          covers: space.tile,
        };
        if (!this.availableSpaces(player).includes(space)) {
          const stillFree = this.availableSpaces(player);
          if (stillFree.length > 0) {
            return this.selectSpace(player, stillFree);
          }
          player.game.log('${0} found no space left for ${1}', (b) => b.player(player).card(this));
        } else {
          player.game.addTile(player, space, tile);
        }
        player.game.increaseOxygenLevel(player, 1);
        player.increaseTerraformRating(1);
        return undefined;
      });
  }
}
