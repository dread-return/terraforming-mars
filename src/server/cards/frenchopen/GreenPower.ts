import {CorporationCard} from '../corporation/CorporationCard';
import {ICorporationCard} from '../corporation/ICorporationCard';
import {CardName} from '../../../common/cards/CardName';
import {Tag} from '../../../common/cards/Tag';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {IPlayer} from '../../IPlayer';
import {IProjectCard} from '../IProjectCard';
import {Space} from '../../boards/Space';
import {Board} from '../../boards/Board';
import {BoardType} from '../../boards/BoardType';
import {Resource} from '../../../common/Resource';

export class GreenPower extends CorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.GREENPOWER,
      tags: [Tag.SCIENCE, Tag.PLANT],
      startingMegaCredits: 48,

      metadata: {
        cardNumber: 'FOC2',
        description: 'You start with 48 M€.',
        renderData: CardRenderer.builder((b) => {
          b.br.br;
          b.megacredits(48);
          b.corpBox('effect', (ce) => {
            ce.vSpace(Size.MEDIUM);
            ce.effect('Your science and plant cards cost 1 M€ less.', (eb) => {
              eb.tag(Tag.SCIENCE).slash().tag(Tag.PLANT).startEffect.megacredits(-1);
            });
            ce.vSpace(Size.TINY);
            ce.effect('When you place a greenery tile, gain 3 M€.', (eb) => {
              eb.greenery({size: Size.SMALL}).startEffect.megacredits(3);
            });
          });
        }),
      },
    });
  }

  public override getCardDiscount(player: IPlayer, card: IProjectCard) {
    return player.tags.cardHasTag(card, Tag.SCIENCE) || player.tags.cardHasTag(card, Tag.PLANT) ? 1 : 0;
  }

  public onTilePlaced(cardOwner: IPlayer, activePlayer: IPlayer, space: Space, boardType: BoardType) {
    if (cardOwner === activePlayer && boardType === BoardType.MARS && Board.isGreenerySpace(space)) {
      cardOwner.stock.add(Resource.MEGACREDITS, 3, {log: true, from: {card: this}});
    }
  }
}
