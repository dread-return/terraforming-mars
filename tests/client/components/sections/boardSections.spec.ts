import {expect} from 'chai';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {fakeGameModel, fakeGameOptionsModel} from '../testHelpers';
import {DEFAULT_EXPANSIONS} from '@/common/cards/GameModule';
import {
  closePopped,
  isCollapsed,
  poppedSection,
  resetSectionStateForTest,
  sectionForPageId,
  sectionsInGame,
  setCollapsed,
  toggleCollapsed,
  togglePopped,
} from '@/client/components/sections/boardSections';
import {simpleColonyModel} from '@/common/models/ColonyModel';
import {ColonyName} from '@/common/colonies/ColonyName';
import {GameModel} from '@/common/models/GameModel';

describe('boardSections', () => {
  const storage = useFakeLocalStorage();
  beforeEach(() => resetSectionStateForTest());

  it('lists only the sections in the game, in page order', () => {
    expect(sectionsInGame(fakeGameModel(), 1)).deep.eq([]);
    expect(sectionsInGame(fakeGameModel(), 2)).deep.eq(['milestones-awards']);

    const game: GameModel = {
      ...fakeGameModel({gameOptions: fakeGameOptionsModel({expansions: {...DEFAULT_EXPANSIONS, deltaProject: true, pathfinders: true}, individualTracks: true})}),
      pathfinders: {venus: 0, earth: 0, mars: 0, jovian: 0, moon: 0},
      colonies: [simpleColonyModel(ColonyName.LUNA)],
    };
    expect(sectionsInGame(game, 2)).deep.eq(['milestones-awards', 'delta', 'pathfinders', 'individual-tracks', 'colonies']);
  });

  it('remembers folded sections', () => {
    expect(isCollapsed('turmoil')).is.false;
    toggleCollapsed('turmoil');
    setCollapsed('colonies', true);
    expect(isCollapsed('turmoil')).is.true;
    expect(storage().getItem('collapsed_sections')).eq('turmoil,colonies');

    // A fresh page load reads them back, ignoring anything it doesn't know.
    storage().setItem('collapsed_sections', 'colonies,nonsense');
    resetSectionStateForTest();
    expect(isCollapsed('colonies')).is.true;
    expect(isCollapsed('turmoil')).is.false;

    setCollapsed('colonies', false);
    expect(storage().getItem('collapsed_sections')).eq('');
  });

  it('opens one section at a time over the page', () => {
    expect(poppedSection()).is.undefined;
    togglePopped('turmoil');
    expect(poppedSection()).eq('turmoil');
    togglePopped('colonies');
    expect(poppedSection()).eq('colonies');
    togglePopped('colonies');
    expect(poppedSection()).is.undefined;
    togglePopped('delta');
    closePopped();
    expect(poppedSection()).is.undefined;
  });

  it('finds the section from its id on the page', () => {
    expect(sectionForPageId('shortkey-turmoil')).eq('turmoil');
    expect(sectionForPageId('shortkey-board')).is.undefined;
  });
});
