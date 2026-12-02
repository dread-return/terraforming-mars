import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import BoardSpaceTile from '@/client/components/board/BoardSpaceTile.vue';
import {SpaceType} from '@/common/boards/SpaceType';
import {TileType} from '@/common/TileType';
import {SpaceModel} from '@/common/models/SpaceModel';
import AdjacencyBonus from '@/client/components/AdjacencyBonus.vue';
import {CardName} from '@/common/cards/CardName';

describe('BoardSpaceTile', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(BoardSpaceTile, {
      ...globalConfig,
      props: {
        space: {
          id: '01',
          bonus: [],
          color: undefined,
          tileType: undefined,
          spaceType: SpaceType.LAND,
          highlight: undefined,
        },
        aresExtension: false,
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  const mount = (space: Partial<SpaceModel>, aresExtension = false) => shallowMount(BoardSpaceTile, {
    ...globalConfig,
    props: {
      space: {bonus: [], color: undefined, highlight: undefined, ...space} as SpaceModel,
      aresExtension,
    },
  });

  it('draws a dome in place of the city under it', () => {
    const wrapper = mount({id: '10', tileType: TileType.CITY, spaceType: SpaceType.LAND, upgrade: 'dome'});
    expect(wrapper.classes()).to.include('board-space-tile--dome');
    expect(wrapper.classes()).to.not.include('board-space-tile--city');
  });

  it('draws a wilderness in place of the greenery under it', () => {
    const wrapper = mount({id: '10', tileType: TileType.GREENERY, spaceType: SpaceType.LAND, upgrade: 'wilderness'});
    expect(wrapper.classes()).to.include('board-space-tile--wilderness');
    expect(wrapper.classes()).to.not.include('board-space-tile--greenery');
  });

  it('draws a city on a colony space with the space city tile', () => {
    const wrapper = mount({id: 'c01', tileType: TileType.CITY, spaceType: SpaceType.COLONY});
    expect(wrapper.classes()).to.include('board-space-tile--space-city');
    expect(wrapper.classes()).to.not.include('board-space-tile--city');
  });

  it('draws a city on the Venus map with the space city tile', () => {
    const wrapper = mount({id: 'v05', tileType: TileType.CITY, spaceType: SpaceType.LAND});
    expect(wrapper.classes()).to.include('board-space-tile--space-city');
  });

  it('uses the space city tile with Ares on too', () => {
    const wrapper = mount({id: 'c01', tileType: TileType.CITY, spaceType: SpaceType.COLONY}, true);
    expect(wrapper.classes()).to.include('board-space-tile--space-city');
  });

  it('keeps the normal city tile on Mars', () => {
    const wrapper = mount({id: '12', tileType: TileType.CITY, spaceType: SpaceType.LAND});
    expect(wrapper.classes()).to.include('board-space-tile--city');
    expect(wrapper.classes()).to.not.include('board-space-tile--space-city');
  });

  describe('adjacency bonus', () => {
    const shows = (space: Partial<SpaceModel>, aresExtension = false) =>
      mount({id: '10', spaceType: SpaceType.LAND, ...space}, aresExtension).findComponent(AdjacencyBonus).exists();

    it('shows fan tiles\' bonuses without Ares', () => {
      expect(shows({tileType: TileType.SEDIMENT})).to.be.true;
      expect(shows({tileType: TileType.BOREHOLES})).to.be.true;
      expect(shows({tileType: TileType.RADIOACTIVE_DEFLUX})).to.be.true;
    });

    it('shows the bonus and the Ares look of official tiles that count without Ares', () => {
      const wrapper = mount({id: '10', spaceType: SpaceType.LAND, tileType: TileType.GREAT_DAM});
      expect(wrapper.findComponent(AdjacencyBonus).exists()).to.be.true;
      expect(wrapper.classes()).to.include('board-space-tile--great-dam-ares');
    });

    it('shows Ares-only tiles\' bonuses only with Ares', () => {
      expect(shows({tileType: TileType.OCEAN_FARM})).to.be.false;
      expect(shows({tileType: TileType.OCEAN_FARM}, true)).to.be.true;
    });

    it('shows an ocean postlude\'s bonus', () => {
      expect(shows({tileType: TileType.OCEAN, spaceType: SpaceType.OCEAN, postlude: CardName.CLOUD_GENERATOR})).to.be.true;
      expect(shows({tileType: TileType.CITY, postlude: CardName.ASTRO_UNIVERSITY})).to.be.false;
    });

    it('shows nothing for plain tiles or when tiles are hidden', () => {
      expect(shows({tileType: TileType.CITY}, true)).to.be.false;
      const hidden = shallowMount(BoardSpaceTile, {
        ...globalConfig,
        props: {space: {id: '10', spaceType: SpaceType.LAND, tileType: TileType.SEDIMENT, bonus: [], color: undefined, highlight: undefined} as SpaceModel, tileView: 'hide'},
      });
      expect(hidden.findComponent(AdjacencyBonus).exists()).to.be.false;
    });
  });
});
