import {shallowMount} from '@vue/test-utils';
import {globalConfig} from '../getLocalVue';
import {expect} from 'chai';
import ChairmanWheel from '@/client/components/turmoil/ChairmanWheel.vue';
import {OUTER_RING_GENERATION} from '@/common/turmoil/ChairmanWheel';

describe('ChairmanWheel', () => {
  function mount(generation: number, pathfinders: boolean) {
    return shallowMount(ChairmanWheel, {...globalConfig, props: {generation, pathfinders}});
  }

  it('shows both circles, outer one greyed out before it opens', () => {
    const wrapper = mount(OUTER_RING_GENERATION - 1, false);
    const rows = wrapper.findAll('tbody tr');
    expect(rows).has.length(5);
    expect(wrapper.text()).contains('Inner circle');
    expect(wrapper.text()).contains(`gen ${OUTER_RING_GENERATION}+`);
    expect(wrapper.findAll('td.chairman-wheel-closed')).has.length(5);
    expect(rows[0].text()).eq('Terraform rating12');
  });

  it('outer circle open from its generation, Mars track row with Pathfinders', () => {
    const wrapper = mount(OUTER_RING_GENERATION, true);
    expect(wrapper.findAll('tbody tr')).has.length(6);
    expect(wrapper.findAll('.chairman-wheel-closed')).has.length(0);
    expect(wrapper.text()).not.contains('gen ');
  });
});
