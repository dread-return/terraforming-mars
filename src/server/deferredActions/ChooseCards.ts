import {IPlayer} from '../IPlayer';
import {CardName} from '../../common/cards/CardName';
import {IProjectCard} from '../cards/IProjectCard';
import {DeferredAction} from './DeferredAction';
import {Priority} from './Priority';
import {SelectCard} from '../inputs/SelectCard';
import {SelectPaymentDeferred} from './SelectPaymentDeferred';
import {LogHelper} from '../LogHelper';
import {oneWayDifference} from '../../common/utils/utils';
import {message} from '../logs/MessageBuilder';
import {Message} from '../../common/logs/Message';
import {Aerotech} from '../cards/community/Aerotech';
import {EpicHooks} from '../cards/epic/EpicHooks';
import {FrenchOpen} from '../cards/frenchopen/FrenchOpen';
import {Resource} from '../../common/Resource';
import {SimpleDeferredAction} from './DeferredAction';

export const LogType = {
  DREW: 'drew',
  BOUGHT: 'bought',
  DREW_VERBOSE: 'drew_verbose',
  BOUGHT_VERBOSE: 'bought_verbose',
} as const;
export type LogType = typeof LogType[keyof typeof LogType];

export type ChooseOptions = {
  keepMax?: number,
  logDrawnCard?: boolean,
  paying?: boolean,
  /** When true (and paying), log the bought cards publicly by name instead of just the count. */
  logBoughtCards?: boolean,
  /** Epic Corporations (Logos Research & Development): this many of the selected cards cost nothing. */
  freeCards?: number,
  /** Epic Corporations (Lazarus Laboratories): afterwards, keep one of the unselected cards for free. */
  keepOneDiscardFree?: boolean,
  /** True for the research phase's purchase (French Open: Planning Restriction). */
  researchPhase?: boolean,
}

export class ChooseCards extends DeferredAction {
  public constructor(
    player: IPlayer,
    public cards: ReadonlyArray<IProjectCard>,
    public options: ChooseOptions = {},
  ) {
    super(player, Priority.DRAW_CARDS);
  }

  public execute() {
    const {options, cards, player} = this;

    let max = options.keepMax || cards.length;
    let msg: string | Message = message('Select ${0} card(s) to keep', (b) => b.number(max));
    if (options.paying) {
      const spendableMegacredits = this.player.spendableMegacredits();
      // NOJO (Epic) buys Jovian cards for free; the exact total is checked once cards are picked.
      const freeToBuy = cards.filter((c) => EpicHooks.cardBuyCost(player, c) === 0).length;
      // Cards may cost nothing (upstream guard against dividing by 0).
      if (player.cardCost > 0) {
        const affordableCards = Math.floor(spendableMegacredits / player.cardCost) + (options.freeCards ?? 0) + freeToBuy;
        max = Math.min(max, affordableCards);
      }
      // French Open: Planning Restriction charges 5 M€ more for keeping more than one card.
      if (options.researchPhase === true) {
        while (max > 1 && EpicHooks.cardBuyTotal(player, cards.slice(0, max), options.freeCards ?? 0) + FrenchOpen.researchAdjustment(player, max) > spendableMegacredits) {
          max--;
        }
      }
      if (max === 0) {
        msg = 'You cannot afford any cards';
      } else if (max < this.cards.length) {
        // We're being offered more cards than we're able to buy
        // So we should be specific on maximum number of cards
        msg = message('Select up to ${0} card(s) to buy', (b) => b.number(max));
      } else {
        msg = 'Select card(s) to buy';
      }
    }

    const min = options.paying ? 0 : options.keepMax;

    const button = max === 0 ? 'Ok' : (options.paying ? 'Buy' : 'Select');
    return new SelectCard(msg, button, cards, {max, min, played: !options.paying})
      .andThen((selected) => {
        if (selected.length > max) {
          throw new Error('Selected too many cards');
        }
        const unselected = oneWayDifference(cards, selected);
        if (options.logDrawnCard === true) {
          LogHelper.logRevealedCards(player, cards);
        }
        const boughtLogType = options.logBoughtCards === true ? LogType.BOUGHT_VERBOSE : LogType.BOUGHT;
        const finish = (logType: LogType) => {
          if (options.keepOneDiscardFree === true && unselected.length > 0) {
            keep(player, selected, [], logType);
            player.game.defer(new SimpleDeferredAction(player, () =>
              new SelectCard('Lazarus Laboratories: keep one of the discarded cards for free', 'Keep', unselected)
                .andThen(([card]) => {
                  keep(player, [card], unselected.filter((c) => c !== card), LogType.DREW);
                  return undefined;
                })));
          } else {
            keep(player, selected, unselected, logType);
          }
        };
        let cost = options.paying ? EpicHooks.cardBuyTotal(player, selected, options.freeCards ?? 0) : 0;
        if (options.paying && options.researchPhase === true) {
          const adjustment = FrenchOpen.researchAdjustment(player, selected.length);
          if (adjustment < 0) {
            player.stock.add(Resource.MEGACREDITS, -adjustment, {log: true, from: {card: CardName.PLANNING_RESTRICTION}});
          } else if (adjustment > 0) {
            cost += adjustment;
            player.game.log('${0} pays ${1} M€ more for keeping more than one card', (b) => b.player(player).number(adjustment));
          }
        }
        if (cost > player.spendableMegacredits()) {
          throw new Error('You cannot afford these cards');
        }
        if (options.paying && cost > 0) {
          player.game.defer(
            new SelectPaymentDeferred(
              player,
              cost,
              {title: message('Select how to spend ${0} M€ for ${1} cards', (b) => b.number(cost).number(selected.length))})
              .andThen(() => finish(boughtLogType)));
        } else {
          finish(options.paying ? boughtLogType : LogType.DREW);
        }
        return undefined;
      });
  }
}

/**
 * Adds `cards` to the player's hand, discards `discards` to the project deck, and logs the outcome per `logType`.
 */
export function keep(player: IPlayer, cards: ReadonlyArray<IProjectCard>, discards: ReadonlyArray<IProjectCard>, logType: LogType = LogType.DREW): void {
  player.cardsInHand.push(...cards);
  player.game.projectDeck.discard(...discards);
  // Epic Corporations: Mars Archives may archive the discarded cards instead.
  EpicHooks.onCardsDiscarded(player, discards);
  // Epic Corporations: Dev Wright.
  EpicHooks.onCardsKept(player, cards.length, logType === LogType.BOUGHT || logType === LogType.BOUGHT_VERBOSE);

  switch (logType) {
  case LogType.DREW_VERBOSE:
    LogHelper.logDrawnCards(player, cards);
    break;
  case LogType.BOUGHT_VERBOSE:
    if (cards.length === 0) {
      player.game.log('${0} bought no cards', (b) => b.player(player));
    } else {
      player.game.log('${0} bought ${1}', (b) => b.player(player).cards(cards));
    }
    break;
  case LogType.DREW:
  case LogType.BOUGHT:
    player.game.log('${0} ${1} ${2} card(s)', (b) => b.player(player).string(logType).number(cards.length));
    if (logType === LogType.BOUGHT) {
      if (cards.length > 0) {
        player.game.log('You bought ${0}', (b) => b.cards(cards), {reservedFor: player});
      }
    } else {
      LogHelper.logDrawnCards(player, cards, /* privateMessage */ true);
    }
    break;
  }
  Aerotech.onDrawCards(player, cards, discards);
}
