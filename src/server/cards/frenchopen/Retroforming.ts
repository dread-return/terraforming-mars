import {IProjectCard} from '../IProjectCard';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {RemoveOceanTile} from '../../deferredActions/RemoveOceanTile';
import {all} from '../Options';

export class Retroforming extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.EVENT,
      name: CardName.RETROFORMING,
      tags: [],
      cost: 15,

      behavior: {
        global: {temperature: -1, oxygen: -1},
      },

      metadata: {
        cardNumber: 'FO15',
        renderData: CardRenderer.builder((b) => {
          b.minus().temperature(1).oxygen(1).nbsp.minus().oceans(1, {all}).asterix();
        }),
        description: 'Lower the temperature and the oxygen 1 step each, and remove an ocean tile from Mars. No one loses TR.',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    player.game.defer(new RemoveOceanTile(player, 'Retroforming: select an ocean tile to remove'));
    return undefined;
  }
}
