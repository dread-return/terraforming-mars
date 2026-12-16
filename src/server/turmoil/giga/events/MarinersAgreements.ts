import {IGlobalEvent} from '../../globalEvents/IGlobalEvent';
import {GlobalEvent} from '../../globalEvents/GlobalEvent';
import {GlobalEventName} from '../../../../common/turmoil/globalEvents/GlobalEventName';
import {PartyName} from '../../../../common/turmoil/PartyName';
import {CardRenderer} from '../../../cards/render/CardRenderer';
import {Resource} from '../../../../common/Resource';
import {Tag} from '../../../../common/cards/Tag';
import {IPlayer} from '../../../IPlayer';
import {Size} from '../../../../common/cards/render/Size';
import {tagsOf, gain, influenceOf} from './GigaEventHelpers';
import {SimpleDeferredAction} from '../../../deferredActions/DeferredAction';
import {SelectCard} from '../../../inputs/SelectCard';
import {message} from '../../../logs/MessageBuilder';
import {inplaceRemove} from '../../../../common/utils/utils';
import {isPostludeCard} from '../../../cards/postludes/IPostludeCard';

export class MarinersAgreements extends GlobalEvent implements IGlobalEvent {
  constructor() {
    super({
      name: GlobalEventName.MARINERS_AGREEMENTS,
      description: 'Gain 2 M€ per city tag you have. Draw and discard 1 postlude card per influence.',
      revealedDelegate: PartyName.CENTRISTS,
      currentDelegate: PartyName.SPOME,
      renderData: CardRenderer.builder((b) => {
        b.megacredits(2).slash().tag(Tag.CITY).br;
        b.text('postlude', {size: Size.SMALL}).slash().influence({size: Size.SMALL});
      }),
    });
  }

  // Read as: draw 1 postlude per influence, then discard as many postludes from your hand (a chance to swap them for
  // better ones). Without Postludes only the M€ half is played.
  public override bespokeResolvePlayer(player: IPlayer) {
    gain(player, Resource.MEGACREDITS, 2 * tagsOf(player, Tag.CITY), this);
    const game = player.game;
    const deck = game.postludes?.deck;
    const count = influenceOf(player);
    if (deck === undefined || count <= 0) {
      return;
    }
    const drawn = deck.drawN(game, count);
    if (drawn.length === 0) {
      return;
    }
    player.cardsInHand.push(...drawn);
    game.log('${0} drew ${1} postlude(s)', (b) => b.player(player).number(drawn.length), {reservedFor: player});
    game.defer(new SimpleDeferredAction(player, () => {
      const postludes = player.cardsInHand.filter(isPostludeCard);
      const n = Math.min(drawn.length, postludes.length);
      return new SelectCard(message('Select ${0} postlude(s) to discard', (b) => b.number(n)), 'Discard', postludes, {min: n, max: n})
        .andThen((cards) => {
          for (const card of cards) {
            inplaceRemove(player.cardsInHand, card);
          }
          deck.discard(...cards);
          game.log('${0} discarded ${1} postlude(s)', (b) => b.player(player).number(cards.length));
          return undefined;
        });
    }));
  }
}
