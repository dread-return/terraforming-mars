import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import SelectCard from '@/client/components/SelectCard.vue';
import {fakePlayerViewModel} from './testHelpers';
import {CardName} from '@/common/cards/CardName';
import {CardModel} from '@/common/models/CardModel';

describe('SelectCard', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(SelectCard, {
      ...globalConfig,
      props: {
        playerView: fakePlayerViewModel(),
        playerinput: {
          title: 'Select a card',
          buttonLabel: 'Save',
          type: 'card',
          cards: [],
          max: 1,
          min: 1,
          showOnlyInLearnerMode: false,
          selectBlueCardAction: false,
          showOwner: false,
          showSelectAll: false,
        },
        onsave: () => {},
        showsave: true,
        showtitle: true,
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('selects the only card when it has to be picked', () => {
    const card = {name: CardName.SHARED_DEPOSITS, resources: undefined, calculatedCost: 0} as unknown as CardModel;
    let saved: unknown;
    const wrapper = shallowMount(SelectCard, {
      ...globalConfig,
      props: {
        playerView: fakePlayerViewModel(),
        playerinput: {
          title: 'Develop it',
          buttonLabel: 'Accept',
          type: 'card',
          cards: [card],
          max: 1,
          min: 1,
          showOnlyInLearnerMode: false,
          selectBlueCardAction: false,
          showOwner: false,
          showSelectAll: false,
        },
        onsave: (r: unknown) => {
          saved = r;
        },
        showsave: true,
        showtitle: true,
      },
    });
    (wrapper.vm as unknown as {saveData: () => void}).saveData();
    expect(saved).deep.eq({type: 'card', cards: [CardName.SHARED_DEPOSITS]});
  });
});
