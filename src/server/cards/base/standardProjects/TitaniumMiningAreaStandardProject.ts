import {IPlayer} from '../../../IPlayer';
import {CardName} from '../../../../common/cards/CardName';
import {CardRenderer} from '../../render/CardRenderer';
import {StandardProjectCard} from '../../StandardProjectCard';
import {Resource} from '../../../../common/Resource';
import {TileType} from '../../../../common/TileType';
import {SpaceBonus} from '../../../../common/boards/SpaceBonus';
import {SelectSpace} from '../../../inputs/SelectSpace';
import {Space} from '../../../boards/Space';

/**
 * The Legacy of Mars (Medea): place a titanium mining area on a space with a titanium placement bonus,
 * next to one of your tiles, and raise your titanium production 1 step. It uses the Mining Area tile.
 * Only on Medea.
 */
export class TitaniumMiningAreaStandardProject extends StandardProjectCard {
  constructor() {
    super({
      name: CardName.TITANIUM_MINING_AREA_STANDARD_PROJECT,
      cost: 12,
      metadata: {
        cardNumber: 'SP-L2',
        renderData: CardRenderer.builder((b) =>
          b.standardProject('Spend 12 M€ to place a mining area on a space with a titanium bonus, next to one of your tiles, and increase your titanium production 1 step.', (eb) => {
            eb.megacredits(12).startAction.tile(TileType.MINING_AREA, true).asterix().production((pb) => pb.titanium(1));
          }),
        ),
      },
    });
  }

  private spaces(player: IPlayer): ReadonlyArray<Space> {
    const board = player.game.board;
    return board.getAvailableSpacesOnLand(player)
      .filter((space) => space.bonus.includes(SpaceBonus.TITANIUM))
      .filter((space) => board.getAdjacentSpaces(space).some((adjacent) =>
        adjacent.player === player && adjacent.tile !== undefined && adjacent.tile.tileType !== TileType.OCEAN));
  }

  protected override bespokeCanAct(player: IPlayer): boolean {
    return this.spaces(player).length > 0;
  }

  actionEssence(player: IPlayer): void {
    player.defer(new SelectSpace('Select a space with a titanium bonus next to one of your tiles', this.spaces(player))
      .andThen((space) => {
        player.game.addTile(player, space, {tileType: TileType.MINING_AREA, card: this.name});
        player.production.add(Resource.TITANIUM, 1, {log: true});
        return undefined;
      }));
  }
}
