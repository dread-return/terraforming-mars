import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import ContaminationTrack from '@/client/components/nuclear/ContaminationTrack.vue';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {isCollapsed, resetSectionStateForTest, setCollapsed} from '@/client/components/sections/boardSections';

describe('ContaminationTrack', () => {
  useFakeLocalStorage();
  beforeEach(() => resetSectionStateForTest());

  it('draws the standard track, 0 to 19, with the marker on the current step', () => {
    const wrapper = shallowMount(ContaminationTrack, {...globalConfig, props: {level: 8}});
    const steps = wrapper.findAll('.contamination-step');
    expect(steps).has.length(20);
    expect(wrapper.find('.contamination-step--current').text()).contains('8');
    expect(wrapper.findAll('.contamination-reward-nuclear-zone')).has.length(5);
    expect(wrapper.findAll('.contamination-reward-heat')).has.length(0);
  });

  it('draws the Alt. track, 0 to 20, with its rewards', () => {
    const wrapper = shallowMount(ContaminationTrack, {...globalConfig, props: {level: 0, alt: true}});
    expect(wrapper.findAll('.contamination-step')).has.length(21);
    expect(wrapper.findAll('.contamination-reward-nuclear-zone')).has.length(4);
    expect(wrapper.findAll('.contamination-reward-heat')).has.length(1);
    expect(wrapper.findAll('.contamination-reward-energy')).has.length(1);
    expect(wrapper.findAll('.contamination-reward-data')).has.length(2);
    expect(wrapper.findAll('.contamination-reward-science')).has.length(1);
    expect(wrapper.findAll('.contamination-reward-radiation')).has.length(3);
  });

  it('folds down to its level on the game page', async () => {
    const wrapper = shallowMount(ContaminationTrack, {...globalConfig, props: {level: 6, foldable: true}});
    const header = wrapper.find('[data-test=contamination-track-header]');
    expect(header.element.tagName).eq('BUTTON');

    await header.trigger('click');
    expect(isCollapsed('contamination')).is.true;
    expect(wrapper.classes()).to.include('contamination-track--folded');
    expect(wrapper.findAll('.contamination-step')).has.length(0);
    expect(wrapper.find('.contamination-track-level').text()).eq('6 / 19');

    await wrapper.find('[data-test=contamination-track-header]').trigger('click');
    expect(isCollapsed('contamination')).is.false;
    expect(wrapper.findAll('.contamination-step')).has.length(20);
  });

  it('can\'t be folded elsewhere', async () => {
    setCollapsed('contamination', true);
    const wrapper = shallowMount(ContaminationTrack, {...globalConfig, props: {level: 6}});
    expect(wrapper.find('[data-test=contamination-track-header]').element.tagName).eq('DIV');
    expect(wrapper.findAll('.contamination-step')).has.length(20);
  });
});
