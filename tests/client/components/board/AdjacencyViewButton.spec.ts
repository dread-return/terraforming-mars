import {shallowMount} from '@vue/test-utils';
import {globalConfig} from '../getLocalVue';
import {expect} from 'chai';
import AdjacencyViewButton from '@/client/components/board/AdjacencyViewButton.vue';
import {AdjacencyView, nextAdjacencyView} from '@/client/components/board/AdjacencyView';

describe('AdjacencyViewButton', () => {
  const mount = (adjacencyView: AdjacencyView) => shallowMount(AdjacencyViewButton, {...globalConfig, props: {adjacencyView}});

  it('cycles show, fade, hide and back', () => {
    expect(nextAdjacencyView('show')).eq('fade');
    expect(nextAdjacencyView('fade')).eq('hide');
    expect(nextAdjacencyView('hide')).eq('show');
  });

  it('labels itself with the current setting', () => {
    for (const view of ['show', 'fade', 'hide'] as const) {
      const wrapper = mount(view);
      expect(wrapper.text()).eq(view);
      expect(wrapper.classes()).to.include('adjacency-view-button--' + view);
      expect(wrapper.attributes('title')).to.include('Adjacency bonuses');
    }
  });

  it('asks for the next setting when clicked', async () => {
    const wrapper = mount('show');
    await wrapper.trigger('click');
    expect(wrapper.emitted('toggleAdjacencyView')?.length).eq(1);
  });
});
