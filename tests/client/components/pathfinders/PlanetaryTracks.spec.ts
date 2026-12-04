import {mount, shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import PlanetaryTracks from '@/client/components/pathfinders/PlanetaryTracks.vue';
import {fakeGameOptionsModel} from '../testHelpers';

describe('PlanetaryTracks', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(PlanetaryTracks, {
      ...globalConfig,
      props: {
        tracks: {
          venus: 0,
          earth: 0,
          mars: 0,
          jovian: 0,
          moon: 0,
        },
        gameOptions: fakeGameOptionsModel(),
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('draws the Mercury track under the Moon when Mercury is in the game', () => {
    const tracks = {venus: 0, earth: 0, mars: 0, jovian: 0, moon: 0};
    const without = mount(PlanetaryTracks, {...globalConfig, props: {tracks, gameOptions: fakeGameOptionsModel()}});
    expect(without.find('[data-test=mercury-planetary-track]').exists()).is.false;

    const wrapper = mount(PlanetaryTracks, {...globalConfig, props: {tracks, gameOptions: fakeGameOptionsModel(), mercury: 5}});
    const rows = wrapper.findAll('.track');
    expect(rows[rows.length - 1].classes()).to.include('track-background-mercury');
    const mercury = wrapper.find('[data-test=mercury-planetary-track]');
    expect(mercury.find('.track-tag-mercury').exists()).is.true;
    // Step 5 is the current one, in both rows.
    expect(mercury.findAll('td.highlight')).has.length(2);
    // Rising player row: a standard resource, assets and a card. Everyone: a card, assets, an Act, and the 2 VP crown.
    expect(mercury.findAll('.reward-asset')).has.length(8);
    expect(mercury.findAll('.reward-act')).has.length(1);
    expect(mercury.findAll('.std-wild-resource')).has.length(1);
    expect(mercury.findAll('.track-icon--most-tags')).has.length(1);
    expect(mercury.find('.vp2').exists()).is.true;
  });
});
