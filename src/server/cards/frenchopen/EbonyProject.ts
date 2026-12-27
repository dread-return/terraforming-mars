import {PreludeCard} from '../prelude/PreludeCard';
import {Tag} from '../../../common/cards/Tag';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {Space} from '../../boards/Space';
import {Board} from '../../boards/Board';
import {BoardType} from '../../boards/BoardType';
import {SelectResource} from '../../inputs/SelectResource';
import {Size} from '../../../common/cards/render/Size';
import {Eternity} from '@/server/cards/eternity/Eternity';

export class EbonyProject extends PreludeCard {
  constructor() {
    super({
      name: CardName.EBONY_PROJECT,
      tags: [Tag.PLANT],

      behavior: {
        greenery: {},
      },

      metadata: {
        cardNumber: 'FOP5',
        renderData: CardRenderer.builder((b) => {
          b.effect('When you place a greenery tile, including this one, gain 1 standard resource.', (eb) => {
            eb.greenery({size: Size.SMALL}).startEffect.wild(1).asterix();
          }).br;
          b.greenery();
        }),
        description: 'Place a greenery tile and raise oxygen 1 step.',
      },
    });
  }

  public onTilePlaced(cardOwner: IPlayer, activePlayer: IPlayer, space: Space, boardType: BoardType) {
    if (cardOwner !== activePlayer || boardType !== BoardType.MARS || !Board.isGreenerySpace(space)) {
      return;
    }
    Eternity.onResourceGained(cardOwner);
    cardOwner.defer(new SelectResource('Ebony Project: gain 1 standard resource').andThen((unit) => {
      cardOwner.stock.add(unit, 1, {log: true, from: {card: this}});
      return undefined;
    }));
  }
}
