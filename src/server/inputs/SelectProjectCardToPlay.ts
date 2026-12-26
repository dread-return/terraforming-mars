import {CardModel} from '../../common/models/CardModel';
import {Payment} from '../../common/inputs/Payment';
import {IProjectCard} from '../cards/IProjectCard';
import {MoonExpansion} from '../moon/MoonExpansion';
import {IPlayer} from '../IPlayer';
import {Config, SelectCardToPlay} from './SelectCardToPlay';
import {Tag} from '../../common/cards/Tag';
import {ResourcesAsMoney} from '@/server/cards/epic/ResourcesAsMoney';

/** Steel/titanium rules for this card that its tags alone don't show (sent to the client's payment widget). */
function paymentOverrides(player: IPlayer, card: IProjectCard): NonNullable<CardModel['paymentOverrides']> | undefined {
  const options = player.paymentOptionsForCard(card);
  const result: NonNullable<CardModel['paymentOverrides']> = {};
  if (options.steel && !card.tags.includes(Tag.BUILDING)) {
    result.steel = true;
  }
  if (options.titanium && !card.tags.includes(Tag.SPACE)) {
    result.titanium = true;
  }
  if (options.steelValue !== undefined) {
    result.steelValue = options.steelValue;
  }
  if (options.graphene && !card.tags.includes(Tag.CITY) && !card.tags.includes(Tag.SPACE)) {
    result.graphene = true;
  }
  if (options.grapheneValue !== undefined) {
    result.grapheneValue = options.grapheneValue;
  }
  // Epic Corporations: OmniDrone Labs' plants, Milky Skyway's energy and corporation resources.
  if (options.plantsValue !== undefined) {
    result.plants = true;
    result.plantsValue = options.plantsValue;
  }
  if (options.energyValue !== undefined) {
    result.energy = true;
    result.energyValue = options.energyValue;
  }
  if (options.epicResources && options.epicValue !== undefined) {
    result.epicResources = true;
    result.epicValue = options.epicValue;
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

export class SelectProjectCardToPlay extends SelectCardToPlay<IProjectCard> {
  constructor(
    player: IPlayer,
    cards: Array<IProjectCard> = player.getPlayableCards(),
    config?: Config) {
    super(player, cards, config);
    this.extras = new Map(
      cards.map((card) => {
        return [
          card.name,
          {
            reserveUnits: ResourcesAsMoney.reserveUnitsFor(player, card.name, MoonExpansion.adjustedReserveCosts(player, card)),
            paymentOverrides: paymentOverrides(player, card),
          },
        ];
      }));
  }

  // Public for tests
  public payAndPlay(card: IProjectCard, payment: Payment) {
    this.player.checkPaymentAndPlayCard(card, payment, this.config?.action);
    this.cb(card);
  }

  protected override validate(card: IProjectCard): void {
    const cardIndex = this.cards.findIndex((c) => c.name === card.name);
    if (this.config?.enabled && this.config.enabled[cardIndex] === false) {
      throw new Error('Unavailable card ' + card.name);
    }
  }
}
