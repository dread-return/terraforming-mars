import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import {fakePublicPlayerModel} from '../testHelpers';
import ColoniesSection from '@/client/components/colonies/ColoniesSection.vue';
import {simpleColonyModel} from '@/common/models/ColonyModel';
import {ColonyName} from '@/common/colonies/ColonyName';

describe('ColoniesSection', () => {
  it('shows each player\'s unused trade fleets and every colony', () => {
    const players = [
      fakePublicPlayerModel({color: 'red', fleetSize: 2, tradesThisGeneration: 1}),
      fakePublicPlayerModel({color: 'blue', fleetSize: 1, tradesThisGeneration: 1}),
    ];
    const colonies = [simpleColonyModel(ColonyName.LUNA), simpleColonyModel(ColonyName.PLUTO)];
    const wrapper = shallowMount(ColoniesSection, {...globalConfig, props: {colonies, players}});

    expect(wrapper.findAll('.colonies-fleet-red')).has.length(1);
    expect(wrapper.findAll('.colonies-fleet-blue')).has.length(0);
    expect(wrapper.findAll('colony-stub')).has.length(2);
  });
});
