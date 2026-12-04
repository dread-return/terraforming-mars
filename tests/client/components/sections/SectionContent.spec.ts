import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import {fakeGameModel, fakePublicPlayerModel} from '../testHelpers';
import SectionContent from '@/client/components/sections/SectionContent.vue';
import {SectionKey} from '@/client/components/sections/boardSections';

describe('SectionContent', () => {
  const players = [fakePublicPlayerModel({color: 'red'}), fakePublicPlayerModel({color: 'blue'})];
  const render = (sectionKey: SectionKey) => shallowMount(SectionContent, {...globalConfig, props: {sectionKey, game: fakeGameModel(), players}});

  it('draws each section with its own component', () => {
    expect(render('milestones-awards').find('milestones-stub').exists()).is.true;
    expect(render('milestones-awards').find('awards-stub').exists()).is.true;
    expect(render('pathfinders').find('planetary-tracks-stub').exists()).is.true;
    expect(render('colonies').find('colonies-section-stub').exists()).is.true;
  });

  it('leaves out the boards\' own titles, since the section header names them', () => {
    expect(render('delta').find('delta-project-board-stub').attributes('showtitle')).eq('false');
    expect(render('individual-tracks').find('individual-tracks-board-stub').attributes('showtitle')).eq('false');
  });

  it('draws nothing for Turmoil when the game has none', () => {
    expect(render('turmoil').find('turmoil-stub').exists()).is.false;
  });
});
