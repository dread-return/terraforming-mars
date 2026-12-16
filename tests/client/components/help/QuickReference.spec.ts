import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import {fakeGameOptionsModel} from '../testHelpers';
import QuickReference from '@/client/components/help/QuickReference.vue';
import {QUICK_REFERENCE, quickReferenceFor} from '@/client/components/help/quickReference';
import {DEFAULT_EXPANSIONS, Expansion} from '@/common/cards/GameModule';
import {BoardName} from '@/common/boards/BoardName';

describe('QuickReference', () => {
  it('has a reminder for every expansion', () => {
    const allOn: Record<Expansion, boolean> = {...DEFAULT_EXPANSIONS};
    for (const key of Object.keys(allOn) as Array<Expansion>) {
      allOn[key] = true;
    }
    const entries = quickReferenceFor(fakeGameOptionsModel({expansions: allOn}));
    for (const key of Object.keys(allOn) as Array<Expansion>) {
      expect(entries.some((e) => e.id === key), key).is.true;
    }
    for (const entry of QUICK_REFERENCE) {
      expect(entry.reminders.length, entry.id).gte(1);
    }
  });

  it('only lists what is in the game', () => {
    const entries = quickReferenceFor(fakeGameOptionsModel({
      expansions: {...DEFAULT_EXPANSIONS, turmoil: true},
      gigaTurmoil: true,
      crises: false,
      boardName: BoardName.GIGA,
    }));
    const ids = entries.map((e) => e.id);
    expect(ids).includes('turmoil');
    expect(ids).includes('giga-turmoil');
    expect(ids).includes('giga-board');
    expect(ids).does.not.include('crises');
    expect(ids).does.not.include('venus');
  });

  it('opens and closes its panel', async () => {
    const wrapper = mount(QuickReference, {
      ...globalConfig,
      props: {gameOptions: fakeGameOptionsModel({expansions: {...DEFAULT_EXPANSIONS, venus: true}})},
      attachTo: document.body,
    });
    expect(document.querySelector('[data-test=quick-reference-panel]')).is.null;
    await wrapper.find('[data-test=quick-reference-button]').trigger('click');
    const panel = document.querySelector('[data-test=quick-reference-panel]');
    expect(panel?.textContent).contains('Venus Next');
    (document.querySelector('[data-test=quick-reference-close]') as HTMLElement).click();
    await wrapper.vm.$nextTick();
    expect(document.querySelector('[data-test=quick-reference-panel]')).is.null;
    wrapper.unmount();
  });
});
