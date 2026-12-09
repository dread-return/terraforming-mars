import {shallowMount} from '@vue/test-utils';
import {globalConfig} from '../getLocalVue';
import {expect} from 'chai';
import CrisesInPlay from '@/client/components/turmoil/CrisesInPlay.vue';
import {CrisisModel, CrisisName} from '@/common/turmoil/Crises';

describe('CrisesInPlay', () => {
  it('shows each crisis with its cubes, empty slots, cost and bans', () => {
    const crises: Array<CrisisModel> = [
      {name: CrisisName.DUST_STORMS, playerCubes: ['red'], silverCubes: 0, needed: 3, cost: 9},
      {name: CrisisName.GLOBAL_COOLING, playerCubes: [], silverCubes: 1, needed: 3, cost: 8},
    ];
    const wrapper = shallowMount(CrisesInPlay, {...globalConfig, props: {crises}});
    const cards = wrapper.findAll('.crisis-card');
    expect(cards).has.length(2);
    expect(cards[0].find('img').attributes('src')).eq('/assets/crises/dust-storms.png');
    expect(cards[0].findAll('.board-cube--red')).has.length(1);
    expect(cards[0].findAll('.crisis-empty-cube')).has.length(2);
    expect(cards[0].text()).contains('9 M€');
    expect(cards[0].text()).contains('no city tiles');
    expect(cards[1].findAll('.crisis-silver-cube')).has.length(1);
    expect(cards[1].text()).contains('temperature cannot rise');
  });
});
