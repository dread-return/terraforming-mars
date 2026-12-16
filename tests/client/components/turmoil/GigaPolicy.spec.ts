import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import GigaPolicy from '@/client/components/turmoil/GigaPolicy.vue';
import {GIGA_DRAWN_BONUSES, GIGA_POLICY_LAYOUTS} from '@/client/components/turmoil/GigaPolicyLayouts';

describe('GigaPolicy', () => {
  it('has a layout for every policy it lists', () => {
    // 48: every party has four policies except Spome (three; its town-tile policy isn't built).
    expect(GIGA_POLICY_LAYOUTS.size).eq(47);
    for (const id of [...GIGA_POLICY_LAYOUTS, ...GIGA_DRAWN_BONUSES]) {
      const wrapper = mount(GigaPolicy, {...globalConfig, props: {id}});
      expect(wrapper.findAll('.giga-policy__row').length, id).to.be.greaterThan(0);
    }
  });

  it('draws an action as cost, arrow and result', () => {
    const wrapper = mount(GigaPolicy, {...globalConfig, props: {id: 'Up02'}});
    expect(wrapper.find('.card-resource-money').text()).eq('10');
    expect(wrapper.find('.card-red-arrow').exists()).is.true;
    expect(wrapper.find('.card-resource-trade-fleet').exists()).is.true;
  });
});
