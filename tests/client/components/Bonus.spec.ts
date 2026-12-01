import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '@tests/client/components/getLocalVue';
import Bonus from '@/client/components/Bonus.vue';
import {SpaceBonus} from '@/common/boards/SpaceBonus';

describe('Bonus', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(Bonus, {
      ...globalConfig,
      props: {
        bonus: [SpaceBonus.STEEL],
      },
    });
    expect(wrapper.exists()).to.be.true;
  });
});

describe('Bonus M€', () => {
  it('draws M€ bonuses as one icon with the amount inside', () => {
    const wrapper = shallowMount(Bonus, {
      ...globalConfig,
      props: {
        bonus: [SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS],
      },
    });
    const icons = wrapper.findAll('i');
    expect(icons).has.length(1);
    expect(icons[0].text()).eq('4');
    expect(icons[0].classes()).contains('board-space-bonus-pos--only');
  });
});
