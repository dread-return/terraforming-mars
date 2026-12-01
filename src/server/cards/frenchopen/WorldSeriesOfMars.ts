import {CorporationCard} from '../corporation/CorporationCard';
import {ICorporationCard} from '../corporation/ICorporationCard';
import {CardName} from '../../../common/cards/CardName';
import {CardType} from '../../../common/cards/CardType';
import {Tag} from '../../../common/cards/Tag';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {IPlayer} from '../../IPlayer';
import {ICard} from '../ICard';
import {IProjectCard} from '../IProjectCard';
import {Resource} from '../../../common/Resource';
import {SelectCard} from '../../inputs/SelectCard';
import {LogHelper} from '../../LogHelper';
import {inplaceRemove} from '../../../common/utils/utils';
import {all} from '../Options';
import {PlayerInput} from '../../PlayerInput';

export class WorldSeriesOfMars extends CorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.WORLD_SERIES_OF_MARS,
      tags: [Tag.EARTH],
      startingMegaCredits: 35,
      initialActionText: 'Reveal a card per player: keep one, deal one to each other player',

      metadata: {
        cardNumber: 'FOC7',
        description: 'You start with 35 M€. As your first action, reveal as many cards as there are players. Take one and give one to each other player.',
        renderData: CardRenderer.builder((b) => {
          b.br.br;
          b.megacredits(35).cards(1).asterix().cards(1, {all}).asterix();
          b.corpBox('effect', (ce) => {
            ce.vSpace(Size.MEDIUM);
            ce.effect('When you play a card with tags, gain 1 M€ per tag you already have that matches one of its tags (max 3 M€ per card).', (eb) => {
              eb.emptyTag().asterix().startEffect.megacredits(1).slash().emptyTag().text('max 3', {size: Size.SMALL});
            });
          });
        }),
      },
    });
  }

  /** M€ for playing `card`: 1 per matching tag you had before, at most 3. The event tag doesn't count. */
  public static bonus(player: IPlayer, card: ICard): number {
    let total = 0;
    for (const tag of card.tags) {
      if (tag === Tag.EVENT) {
        continue;
      }
      // Tags in play now include this card's own, unless it is an event.
      const own = card.type === CardType.EVENT ? 0 : card.tags.filter((t) => t === tag).length;
      total += Math.max(0, player.tags.count(tag, 'raw') - own);
    }
    return Math.min(3, total);
  }

  public onCardPlayed(player: IPlayer, card: ICard) {
    if (card.type === CardType.CORPORATION) {
      return undefined;
    }
    const bonus = WorldSeriesOfMars.bonus(player, card);
    if (bonus > 0) {
      player.stock.add(Resource.MEGACREDITS, bonus, {log: true, from: {card: this}});
    }
    return undefined;
  }

  public override initialAction(player: IPlayer) {
    const game = player.game;
    const cards = game.projectDeck.drawN(game, game.players.length, 'top');
    if (cards.length === 0) {
      return undefined;
    }
    LogHelper.logRevealedCards(player, cards);
    const remaining: Array<IProjectCard> = [...cards];
    const others = player.opponents;

    const give = (index: number): PlayerInput | undefined => {
      if (remaining.length === 0) {
        return undefined;
      }
      if (index >= others.length) {
        game.projectDeck.discard(...remaining);
        return undefined;
      }
      const target = others[index];
      if (remaining.length === 1) {
        const card = remaining.pop() as IProjectCard;
        target.cardsInHand.push(card);
        game.log('${0} gave ${1} to ${2}', (b) => b.player(player).card(card).player(target));
        return give(index + 1);
      }
      return new SelectCard(`World Series of Mars: give a card to ${target.name}`, 'Give', [...remaining]).andThen(([card]) => {
        inplaceRemove(remaining, card);
        target.cardsInHand.push(card);
        game.log('${0} gave ${1} to ${2}', (b) => b.player(player).card(card).player(target));
        return give(index + 1);
      });
    };

    return new SelectCard('World Series of Mars: keep a card', 'Keep', [...remaining]).andThen(([card]) => {
      inplaceRemove(remaining, card);
      player.cardsInHand.push(card);
      game.log('${0} kept a card', (b) => b.player(player));
      return give(0);
    });
  }
}
