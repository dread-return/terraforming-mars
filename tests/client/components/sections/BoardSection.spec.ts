import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import BoardSection from '@/client/components/sections/BoardSection.vue';
import {isCollapsed, resetSectionStateForTest} from '@/client/components/sections/boardSections';

describe('BoardSection', () => {
  useFakeLocalStorage();
  beforeEach(() => resetSectionStateForTest());

  const mountSection = () => mount(BoardSection, {
    ...globalConfig,
    props: {sectionKey: 'turmoil'},
    slots: {default: '<div class="inside">Parties</div>'},
  });

  it('shows a header with the section name and the section under it', () => {
    const wrapper = mountSection();
    expect(wrapper.attributes('id')).eq('shortkey-turmoil');
    expect(wrapper.find('[data-test=board-section-header]').text()).to.include('Turmoil');
    expect(wrapper.find('.section-icon--turmoil').exists()).is.true;
    expect(wrapper.find('[data-test=board-section-body]').isVisible()).is.true;
  });

  it('folds away and opens again when the header is clicked', async () => {
    const wrapper = mountSection();
    const header = wrapper.find('[data-test=board-section-header]');

    await header.trigger('click');
    expect(isCollapsed('turmoil')).is.true;
    expect(wrapper.classes()).to.include('board-section--collapsed');
    expect(wrapper.find('[data-test=board-section-body]').attributes('style')).to.include('display: none');
    expect(header.attributes('aria-expanded')).eq('false');
    expect(header.text()).to.include('(hidden)');

    await header.trigger('click');
    expect(isCollapsed('turmoil')).is.false;
    expect(wrapper.find('[data-test=board-section-body]').attributes('style') ?? '').not.to.include('display: none');
  });

  it('keeps its folded summary in sight only while folded', async () => {
    const wrapper = mount(BoardSection, {
      ...globalConfig,
      props: {sectionKey: 'turmoil'},
      slots: {default: '<div class="inside">Parties</div>', folded: '<div class="summary">Reds</div>'},
    });
    expect(wrapper.find('.summary').exists()).is.false;
    await wrapper.find('[data-test=board-section-header]').trigger('click');
    expect(wrapper.find('.summary').exists()).is.true;
  });
});
