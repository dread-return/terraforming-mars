import {IParty} from '../parties/IParty';
import {Party} from '../parties/Party';
import {PartyName} from '../../../common/turmoil/PartyName';
import {Resource} from '../../../common/Resource';
import {Tag} from '../../../common/cards/Tag';
import {IPolicy} from '../Policy';
import {IPlayer} from '../../IPlayer';
import {buyFirstCardPolicy, canUsePartyAction, cardsWithTagRequirement, logPartyAction, MegacreditBonus} from './GigaHelpers';
import {Postludes} from '../../postludes/Postludes';
import {ChoosePostlude} from '../../deferredActions/ChoosePostlude';
import {SelectPaymentDeferred} from '../../deferredActions/SelectPaymentDeferred';
import {SimpleDeferredAction} from '../../deferredActions/DeferredAction';
import {TITLES} from '../../inputs/titles';
import {OrOptions} from '../../inputs/OrOptions';
import {SelectOption} from '../../inputs/SelectOption';
import {PlayerInput} from '../../PlayerInput';
import {message} from '../../logs/MessageBuilder';
import {getCandidates} from '../../ma/MilestoneAwardSelector';
import {milestoneManifest} from '../../milestones/Milestones';
import {awardManifest} from '../../awards/Awards';
import {IndividualTracks} from '../../individualTracks/IndividualTracks';

const from = {partyName: PartyName.TRANSHUMANISTS};

const BONUS_A = new MegacreditBonus('Tb01', PartyName.TRANSHUMANISTS,
  'Gain 1 M€ for every wild tag and every card with a tag requirement you have',
  (player) => player.tags.count(Tag.WILD, 'raw') + cardsWithTagRequirement(player));

const BONUS_B = new MegacreditBonus('Tb02', PartyName.TRANSHUMANISTS,
  'Gain 2 M€ for every milestone you claimed, award you funded and postlude you played',
  (player) => {
    const game = player.game;
    return 2 * (game.claimedMilestones.filter((m) => m.player === player).length +
      game.fundedAwards.filter((a) => a.player === player).length +
      (Postludes.enabled(game) ? Postludes.played(player).length : 0));
  });

const POLICY_1: IPolicy = {
  id: 'Tp01',
  description: 'You are considered to have 1 more wild tag',
  tagBonus: (_player: IPlayer, tag: Tag) => tag === Tag.WILD ? 1 : 0,
};

const POLICY_2: IPolicy = {
  id: 'Tp02',
  description: 'Gain 2 M€ every time you play a standard project',
  onStandardProject(player: IPlayer) {
    player.stock.add(Resource.MEGACREDITS, 2, {log: true, from});
  },
};

// Policy 3 as printed buys a postlude. Without Postludes it buys the first card with a tag requirement instead (the
// Transhumanists' own kind of card), so the party keeps four policies (Leo, 2026-12-16).
const BUY_TAG_REQUIREMENT_CARD = buyFirstCardPolicy('Tp03', PartyName.TRANSHUMANISTS, '',
  [{title: 'Buy the first card with a tag requirement', include: (card) => card.requirements.some((r) => r.tag !== undefined)}]);

const POLICY_3: IPolicy = {
  id: 'Tp03',
  description: 'Action: pay 5 M€ to gain a postlude (draw 4, keep 1). Without Postludes: pay 4 M€ to buy the first card with a tag requirement',
  canAct(player: IPlayer) {
    if (!Postludes.enabled(player.game)) {
      return BUY_TAG_REQUIREMENT_CARD.canAct?.(player) === true;
    }
    return canUsePartyAction(player) && player.canAfford(5);
  },
  action(player: IPlayer) {
    const game = player.game;
    if (!Postludes.enabled(game)) {
      return BUY_TAG_REQUIREMENT_CARD.action?.(player);
    }
    logPartyAction(player, PartyName.TRANSHUMANISTS);
    player.politicalAgendasActionUsedCount++;
    game.defer(new SelectPaymentDeferred(player, 5, {title: TITLES.payForPartyAction(PartyName.TRANSHUMANISTS)}))
      .andThen(() => {
        game.log('${0} gained a postlude (Transhumanists)', (b) => b.player(player));
        game.defer(new ChoosePostlude(player));
      });
    return undefined;
  },
};

/**
 * Policy 4: spend 10 M€ to draw 2 milestones or awards not in the game, swap one of them in for one nobody has claimed
 * or funded, and claim or fund it at once if you can.
 */
const POLICY_4: IPolicy = {
  id: 'Tp04',
  description: 'Action: spend 10 M€ to draw 2 milestones or awards and put one in place of one nobody has claimed or funded. You may claim or fund it at once',
  canAct(player: IPlayer) {
    return canUsePartyAction(player) && player.canAfford(10) && swapChoices(player).length > 0;
  },
  action(player: IPlayer) {
    const game = player.game;
    const choose = (kind: 'milestone' | 'award') => {
      logPartyAction(player, PartyName.TRANSHUMANISTS);
      player.politicalAgendasActionUsedCount++;
      game.defer(new SelectPaymentDeferred(player, 10, {title: TITLES.payForPartyAction(PartyName.TRANSHUMANISTS)}))
        .andThen(() => game.defer(new SimpleDeferredAction(player, () => kind === 'milestone' ? swapMilestone(player) : swapAward(player))));
      return undefined;
    };
    const kinds = swapChoices(player);
    if (kinds.length === 1) {
      return choose(kinds[0]);
    }
    return new OrOptions(
      new SelectOption('Draw 2 milestones').andThen(() => choose('milestone')),
      new SelectOption('Draw 2 awards').andThen(() => choose('award')));
  },
};

/** Which of milestones and awards can be swapped: one nobody has taken, and new ones to draw. */
function swapChoices(player: IPlayer): Array<'milestone' | 'award'> {
  const game = player.game;
  const [milestones, awards] = getCandidates(game.gameOptions);
  const result: Array<'milestone' | 'award'> = [];
  const inGameM = new Set(game.milestones.map((m) => m.name));
  const inGameA = new Set(game.awards.map((a) => a.name));
  if (game.milestones.some((m) => !game.milestoneClaimed(m)) && milestones.some((n) => !inGameM.has(n))) {
    result.push('milestone');
  }
  if (game.awards.some((a) => !game.hasBeenFunded(a)) && awards.some((n) => !inGameA.has(n))) {
    result.push('award');
  }
  return result;
}

function draw<T extends string>(names: ReadonlyArray<T>, inGame: ReadonlySet<string>, player: IPlayer): Array<T> {
  const pool = names.filter((n) => !inGame.has(n));
  const drawn: Array<T> = [];
  while (drawn.length < 2 && pool.length > 0) {
    drawn.push(pool.splice(Math.floor(player.game.rng.nextInt(pool.length)), 1)[0]);
  }
  return drawn;
}

function swapMilestone(player: IPlayer): PlayerInput | undefined {
  const game = player.game;
  const drawn = draw(getCandidates(game.gameOptions)[0], new Set(game.milestones.map((m) => m.name)), player)
    .map((name) => milestoneManifest.createOrThrow(name));
  const open = game.milestones.filter((m) => !game.milestoneClaimed(m));
  if (drawn.length === 0 || open.length === 0) {
    return undefined;
  }
  return new OrOptions(...drawn.map((incoming) => new SelectOption(message('Put in ${0}', (b) => b.milestone(incoming))).andThen(() =>
    new OrOptions(...open.map((outgoing) => new SelectOption(message('In place of ${0}', (b) => b.milestone(outgoing))).andThen(() => {
      game.milestones[game.milestones.indexOf(outgoing)] = incoming;
      game.log('${0} replaced the ${1} milestone with ${2} (Transhumanists)', (b) => b.player(player).milestone(outgoing).milestone(incoming));
      if (!player.claimableMilestones().includes(incoming)) {
        return undefined;
      }
      return new OrOptions(
        new SelectOption(message('Claim ${0} now', (b) => b.milestone(incoming))).andThen(() => {
          player.claimMilestone(incoming);
          return undefined;
        }),
        new SelectOption('Not now'));
    }))).setTitle('Select the milestone to replace'))))
    .setTitle('Select the milestone to put in');
}

function swapAward(player: IPlayer): PlayerInput | undefined {
  const game = player.game;
  const drawn = draw(getCandidates(game.gameOptions)[1], new Set(game.awards.map((a) => a.name)), player)
    .map((name) => awardManifest.createOrThrow(name));
  const open = game.awards.filter((a) => !game.hasBeenFunded(a));
  if (drawn.length === 0 || open.length === 0) {
    return undefined;
  }
  return new OrOptions(...drawn.map((incoming) => new SelectOption(message('Put in ${0}', (b) => b.award(incoming))).andThen(() =>
    new OrOptions(...open.map((outgoing) => new SelectOption(message('In place of ${0}', (b) => b.award(outgoing))).andThen(() => {
      game.awards[game.awards.indexOf(outgoing)] = incoming;
      game.log('${0} replaced the ${1} award with ${2} (Transhumanists)', (b) => b.player(player).award(outgoing).award(incoming));
      const cost = player.awardFundingCost();
      if (!player.canAfford(cost) || (game.allAwardsFunded() && !IndividualTracks.hasExtraClaim(player))) {
        return undefined;
      }
      return new OrOptions(
        player.fundAward(incoming),
        new SelectOption('Not now'));
    }))).setTitle('Select the award to replace'))))
    .setTitle('Select the award to put in');
}

export class GigaTranshumanists extends Party implements IParty {
  readonly name = PartyName.TRANSHUMANISTS;
  readonly bonuses = [BONUS_A, BONUS_B];
  readonly policies = [POLICY_1, POLICY_2, POLICY_3, POLICY_4];
}
