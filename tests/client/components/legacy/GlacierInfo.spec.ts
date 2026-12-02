import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import GlacierInfo from '@/client/components/legacy/GlacierInfo.vue';
import {BoardName} from '@/common/boards/BoardName';

describe('GlacierInfo', () => {
  it('shows the rules while hovered', async () => {
    const wrapper = shallowMount(GlacierInfo, {...globalConfig, props: {boardName: BoardName.LEGACY_MARS}});
    expect(wrapper.find('[data-test="glacier-info-panel"]').exists()).is.false;
    await wrapper.trigger('mouseenter');
    const panel = wrapper.find('[data-test="glacier-info-panel"]');
    expect(panel.text()).contains('Glaciers');
    expect(panel.text()).contains('up to 15');
    await wrapper.trigger('mouseleave');
    expect(wrapper.find('[data-test="glacier-info-panel"]').exists()).is.false;
  });

  it('keeps the rules open once clicked', async () => {
    const wrapper = shallowMount(GlacierInfo, {...globalConfig, props: {boardName: BoardName.LEGACY_MEDEA}});
    await wrapper.find('[data-test="glacier-info-tile"]').trigger('click');
    await wrapper.trigger('mouseleave');
    const panel = wrapper.find('[data-test="glacier-info-panel"]');
    expect(panel.text()).contains('11 glaciers');
    await wrapper.find('[data-test="glacier-info-tile"]').trigger('click');
    expect(wrapper.find('[data-test="glacier-info-panel"]').exists()).is.false;
  });

  it('describes melting ice on Ganymede', async () => {
    const wrapper = shallowMount(GlacierInfo, {...globalConfig, props: {boardName: BoardName.LEGACY_GANYMEDE}});
    await wrapper.trigger('mouseenter');
    expect(wrapper.find('[data-test="glacier-info-panel"]').text()).contains('Ice and melting');
  });
});

describe('GlacierInfo, Proxima', () => {
  it('explains the zones', async () => {
    const wrapper = shallowMount(GlacierInfo, {...globalConfig, props: {boardName: BoardName.LEGACY_PROXIMA}});
    await wrapper.trigger('mouseenter');
    const text = wrapper.find('[data-test="glacier-info-panel"]').text();
    expect(text).contains('Proxima\'s zones');
    expect(text).contains('Furnace Zone');
    expect(text).contains('Twilight farming');
  });
});
