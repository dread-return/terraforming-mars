import {IParty} from '../parties/IParty';
import {Party} from '../parties/Party';
import {PartyName} from '../../../common/turmoil/PartyName';
import {Resource} from '../../../common/Resource';
import {CardType} from '../../../common/cards/CardType';
import {IPolicy} from '../Policy';
import {IPlayer} from '../../IPlayer';
import {ICard} from '../../cards/ICard';
import {buyFirstCardPolicy, canUsePartyAction, logPartyAction, MegacreditBonus} from './GigaHelpers';
import {SendDelegateToArea} from '../../deferredActions/SendDelegateToArea';

const from = {partyName: PartyName.POPULISTS};

const BONUS_A = new MegacreditBonus('Pb01', PartyName.POPULISTS,
  'Gain 1 M€ for every event you have played',
  (player) => player.getPlayedEventsCount());

// Populists bonus B ("2 M€ for every population and face-up faction card") and policy 2 ("pay 4 M€, gain one population
// from any sector") are printed for the Populations and Factions expansion, which this game won't have (Leo,
// 2026-12-16). These two stand in for them, so Populists keep two bonuses and four policies.
const BONUS_B = new MegacreditBonus('Pb02', PartyName.POPULISTS,
  'Gain 1 M€ for every card with VP you have played',
  (player) => playedCardsWithVP(player));

/** Project cards in play that score VP (a fixed positive number or a formula). */
function playedCardsWithVP(player: IPlayer): number {
  let count = 0;
  for (const card of player.tableau) {
    if (card.type === CardType.CORPORATION || card.type === CardType.PRELUDE || card.type === CardType.CEO) {
      continue;
    }
    const vp = card.victoryPoints;
    if (vp !== undefined && !(typeof vp === 'number' && vp <= 0)) {
      count++;
    }
  }
  return count;
}

const POLICY_2: IPolicy = {
  id: 'Pp02',
  description: 'Action: pay 4 M€ to send 2 delegates from your reserve to one party',
  canAct(player: IPlayer) {
    const turmoil = player.game.turmoil;
    return turmoil !== undefined && canUsePartyAction(player) && player.canAfford(4) && turmoil.delegateReserve.has(player);
  },
  action(player: IPlayer) {
    logPartyAction(player, PartyName.POPULISTS);
    player.politicalAgendasActionUsedCount++;
    // Stand-in for the printed "gain one population" (Leo, 2026-12-16: a cheap mass rally). Two if the reserve has them.
    const count = Math.min(2, player.game.turmoil?.delegateReserve.get(player) ?? 0);
    player.game.defer(new SendDelegateToArea(player, `Select where to send ${count} delegate(s)`, {cost: 4, count}));
    return undefined;
  },
};

const POLICY_1: IPolicy = {
  id: 'Pp01',
  description: 'Every time you play a card with VP (positive or negative), gain or pay twice that many M€',
  onCardPlayed(player: IPlayer, card: ICard) {
    // Only fixed VP count. Cards that score by a formula are not covered.
    const vp = typeof card.victoryPoints === 'number' ? card.victoryPoints : 0;
    if (vp > 0) {
      player.stock.add(Resource.MEGACREDITS, 2 * vp, {log: true, from});
    } else if (vp < 0) {
      player.stock.deduct(Resource.MEGACREDITS, Math.min(-2 * vp, player.megaCredits), {log: true, from});
    }
  },
};

const POLICY_3: IPolicy = {
  id: 'Pp03',
  description: 'Draw a card every time you play an event card',
  onCardPlayed(player: IPlayer, card: ICard) {
    if (card.type === CardType.EVENT) {
      player.drawCard();
    }
  },
};

const POLICY_4 = buyFirstCardPolicy('Pp04', PartyName.POPULISTS,
  'Action: spend 4 M€ to buy the first card with the event tag',
  [{title: 'Buy the first event card', include: (card) => card.type === CardType.EVENT}]);

export class GigaPopulists extends Party implements IParty {
  readonly name = PartyName.POPULISTS;
  readonly bonuses = [BONUS_A, BONUS_B];
  readonly policies = [POLICY_1, POLICY_2, POLICY_3, POLICY_4];
}
