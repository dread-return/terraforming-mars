import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import IndustryInfo from '@/client/components/industries/IndustryInfo.vue';

describe('IndustryInfo', () => {
  it('shows the industry limit while hovered', async () => {
    const wrapper = shallowMount(IndustryInfo, {...globalConfig, props: {max: 5}});
    expect(wrapper.find('[data-test="industry-info-panel"]').exists()).is.false;
    await wrapper.trigger('mouseenter');
    const panel = wrapper.find('[data-test="industry-info-panel"]');
    expect(panel.text()).contains('Max. 5 industries per player');
    expect(panel.find('a').attributes('href')).eq('/rules?page=industries');
    await wrapper.trigger('mouseleave');
    expect(wrapper.find('[data-test="industry-info-panel"]').exists()).is.false;
  });

  it('stays open once clicked, and shows the GIGA board limit', async () => {
    const wrapper = shallowMount(IndustryInfo, {...globalConfig, props: {max: 13, shifted: true}});
    expect(wrapper.classes()).contains('industry-info--shifted');
    await wrapper.find('[data-test="industry-info-tile"]').trigger('click');
    await wrapper.trigger('mouseleave');
    expect(wrapper.find('[data-test="industry-info-panel"]').text()).contains('Max. 13 industries per player');
    await wrapper.find('[data-test="industry-info-tile"]').trigger('click');
    expect(wrapper.find('[data-test="industry-info-panel"]').exists()).is.false;
  });
});
