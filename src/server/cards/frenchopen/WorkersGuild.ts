import {ActiveCorporationCard} from '../corporation/CorporationCard';
import {ICorporationCard} from '../corporation/ICorporationCard';
import {CardName} from '../../../common/cards/CardName';
import {Tag} from '../../../common/cards/Tag';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {IPlayer} from '../../IPlayer';
import {IProjectCard} from '../IProjectCard';
import {SelectProjectCardToPlay} from '../../inputs/SelectProjectCardToPlay';
import {digit} from '../Options';

export class WorkersGuild extends ActiveCorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.WORKERS_GUILD,
      tags: [Tag.BUILDING],
      startingMegaCredits: 24,
      behavior: {
        stock: {steel: 10},
        production: {steel: 2},
      },
      action: {},

      metadata: {
        cardNumber: 'FOC4',
        description: 'You start with 24 M€, 10 steel and 2 steel production.',
        renderData: CardRenderer.builder((b) => {
          b.br.br;
          b.megacredits(24).steel(10, {digit}).production((pb) => pb.steel(2));
          b.corpBox('action', (ce) => {
            ce.vSpace(Size.MEDIUM);
            ce.action('Play a card from your hand, paying with steel as if it had a building tag.', (eb) => {
              eb.empty().startAction.cards(1).asterix().colon().steel(1).equals().tag(Tag.BUILDING);
            });
          });
        }),
      },
    });
  }

  public data: {pending?: boolean} = {};

  /** Cards in hand playable when steel pays for them. */
  private playable(player: IPlayer): Array<IProjectCard> {
    const previous = this.data.pending;
    this.data.pending = true;
    try {
      return player.getPlayableCards();
    } finally {
      this.data.pending = previous;
    }
  }

  public override bespokeCanAct(player: IPlayer) {
    return this.playable(player).length > 0;
  }

  public override bespokeAction(player: IPlayer) {
    const cards = this.playable(player);
    this.data.pending = true;
    return new SelectProjectCardToPlay(player, cards).andThen(() => {
      this.data.pending = false;
      return undefined;
    });
  }
}
