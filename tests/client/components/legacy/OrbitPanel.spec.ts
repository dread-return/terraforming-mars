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
