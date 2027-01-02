import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {Tag} from '@/common/cards/Tag';
import {cast} from '@/common/utils/utils';
import {newCard} from '@/server/createCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {Faraday} from '@/server/cards/ceos/Faraday';
import {Tate} from '@/server/cards/ceos/Tate';
import {ACE} from '@/server/cards/epic/ACE';
import {Galacticer} from '@/server/cards/epic/Galacticer';
import {HeatFieldManipulator} from '@/server/cards/eternity/HeatFieldManipulator';
import {HiddenAgendaRevealed} from '@/server/cards/eternity/HiddenAgendaRevealed';
import {NewHorizon} from '@/server/cards/eternity/NewHorizon';
import {ProjectIncubator} from '@/server/cards/frenchopen/ProjectIncubator';
import {TargetedResearch} from '@/server/cards/idesofmars/TargetedResearch';
import {RareTalent} from '@/server/cards/mercury/RareTalent';
import {PublicSponsoredGrant} from '@/server/cards/pathfinders/PublicSponsoredGrant';
import {UndergroundResearchCenter} from '@/server/cards/underworld/UndergroundResearchCenter';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectCard} from '@/server/inputs/SelectCard';
import {PlayerInput} from '@/server/PlayerInput';
import {TestPlayer} from '../TestPlayer';
import {testGame} from '../TestGame';
import {fakeCard, runAllActions} from '../TestingUtils';

describe('GalacticSearch', () => {
  const runs: ReadonlyArray<{name: CardName, choose: (player: TestPlayer) => PlayerInput | undefined | void}> = [
    {name: CardName.TATE, choose: (player) => new Tate().action(player)},
    {name: CardName.ACE, choose: (player) => new ACE().initialAction(player)},
    {name: CardName.HEAT_FIELD_MANIPULATOR, choose: (player) => new HeatFieldManipulator().action(player)},
    {name: CardName.HIDDEN_AGENDA_REVEALED, choose: (player) => new HiddenAgendaRevealed().bespokePlay(player)},
    {name: CardName.NEW_HORIZON, choose: (player) => new NewHorizon().bespokePlay(player)},
    {name: CardName.PUBLIC_SPONSORED_GRANT, choose: (player) => new PublicSponsoredGrant().bespokePlay(player)},
    {name: CardName.RARE_TALENT, choose: (player) => new RareTalent().victory(player)},
    {name: CardName.TARGETED_RESEARCH, choose: (player) => new TargetedResearch().bespokePlay(player)},
    {name: CardName.UNDERGROUND_RESEARCH_CENTER, choose: (player) => new UndergroundResearchCenter().bespokePlay(player)},
  ];
  for (const run of runs) {
    it(`${run.name} can't search for galactic tags`, () => {
      const [game, player] = testGame(2, {expansions: {solaris: true}});
      expect(game.tags).includes(Tag.GALACTIC);
      let input = run.choose(player) ?? undefined;
      if (input === undefined) {
        runAllActions(game);
        input = player.popWaitingFor();
      }
      const titles = cast(input, OrOptions).options.map((option) => JSON.stringify(option.title));
      expect(titles.some((title) => title.includes(Tag.SCIENCE))).is.true;
      expect(titles.some((title) => title.includes(Tag.GALACTIC))).is.false;
    });
  }

  it('Faraday does not reward galactic tags', () => {
    const [game, player] = testGame(2);
    player.megaCredits = 3;
    player.tagsForTest = {galactic: 5};
    new Faraday().onCardPlayed(player, fakeCard({tags: [Tag.GALACTIC]}));
    runAllActions(game);
    expect(player.popWaitingFor()).is.undefined;
  });

  it('Project Incubator does not match galactic tags', () => {
    const [game, player] = testGame(2);
    const card = new ProjectIncubator();
    const discarded = newCard(CardName.CONTROLLING_IMPORTANT_SPACE_MARKETS) as IProjectCard;
    player.cardsInHand = [discarded];
    expect(card.canAct(player)).is.false;

    const moon = newCard(CardName.ARTIFICIAL_MOON) as IProjectCard;
    const earth = fakeCard({tags: [Tag.EARTH]});
    player.cardsInHand = [moon];
    // The top of the deck is the end of the array.
    game.projectDeck.drawPile.push(earth, discarded);
    cast(card.action(player), SelectCard).cb([moon]);
    runAllActions(game);
    expect(player.cardsInHand).deep.eq([earth]);
  });

  it('Galacticer still finds a galactic tag', () => {
    const [game, player] = testGame(2, {expansions: {solaris: true}});
    new Galacticer().initialAction(player);
    runAllActions(game);
    expect(player.cardsInHand).has.length(1);
    expect(player.cardsInHand[0].tags).includes(Tag.GALACTIC);
  });
});
