import {shallowMount} from '@vue/test-utils';
import {globalConfig} from '../getLocalVue';
import {expect} from 'chai';
import OrbitPanel from '@/client/components/legacy/OrbitPanel.vue';

describe('OrbitPanel', () => {
  it('lists the planets and who visited them', () => {
    const wrapper = shallowMount(OrbitPanel, {
      ...globalConfig,
      props: {model: {planets: [{planet: 'venus'}, {planet: 'mars', visitedBy: 'red'}]}},
    });
    expect(wrapper.findAll('.orbit-planet')).has.length(2);
    expect(wrapper.find('[data-test="orbit-venus"]').text()).contains('Discard 2 cards to gain 1 TR');
    expect(wrapper.find('[data-test="orbit-venus"] .orbit-planet-visitor').exists()).is.false;
    expect(wrapper.find('[data-test="orbit-mars"] .orbit-planet-visitor').classes()).contains('player_bg_color_red');
  });
});

describe('OrbitPanel, with an orbit track', () => {
  it('shows the ships on the track', () => {
    const wrapper = shallowMount(OrbitPanel, {
      ...globalConfig,
      props: {model: {
        planets: [{planet: 'earth'}],
        trackSteps: 3,
        ships: [{color: 'red', position: 0}, {color: 'blue', position: 3}],
      }},
    });
    expect(wrapper.findAll('.orbit-track-cell')).has.length(4);
    expect(wrapper.find('[data-test="orbit-step-0"] [data-test="orbit-ship-red"]').exists()).is.true;
    expect(wrapper.find('[data-test="orbit-step-3"]').classes()).contains('orbit-track-cell--orbit');
    expect(wrapper.find('[data-test="orbit-step-3"] [data-test="orbit-ship-blue"]').exists()).is.true;
  });

  it('has no track without one', () => {
    const wrapper = shallowMount(OrbitPanel, {...globalConfig, props: {model: {planets: [{planet: 'earth'}]}}});
    expect(wrapper.find('[data-test="orbit-track"]').exists()).is.false;
  });
});
