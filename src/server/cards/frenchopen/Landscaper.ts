import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {Space} from '../../boards/Space';
import {Board} from '../../boards/Board';
import {Size} from '../../../common/cards/render/Size';
import {GainResourcesDeferred} from '../../deferredActions/GainResourcesDeferred';
import {Resource} from '../../../common/Resource';
import {Priority} from '../../deferredActions/Priority';
import {all} from '../Options';

export class Landscaper extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.LANDSCAPER,
      tags: [Tag.PLANT],
      cost: 16,
      requirements: {cities: 2, all},

      metadata: {
        cardNumber: 'FO03',
        renderData: CardRenderer.builder((b) => {
          b.effect('When any city tile is placed, gain 2 plants.', (eb) => {
            eb.city({size: Size.SMALL, all}).startEffect.plants(2);
          });
        }),
        description: 'Requires 2 city tiles in play.',
      },
    });
  }

  public onTilePlaced(cardOwner: IPlayer, activePlayer: IPlayer, space: Space) {
    if (Board.isCitySpace(space)) {
      cardOwner.game.defer(
        new GainResourcesDeferred(cardOwner, Resource.PLANTS, {count: 2, log: true}),
        cardOwner.id !== activePlayer.id ? Priority.OPPONENT_TRIGGER : undefined,
      );
    }
  }
}
