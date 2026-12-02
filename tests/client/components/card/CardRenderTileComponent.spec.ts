import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import CardRenderTileComponent from '@/client/components/card/CardRenderTileComponent.vue';
import {TileType} from '@/common/TileType';
import AdjacencyBonus from '@/client/components/AdjacencyBonus.vue';
import {ICardRenderTile} from '@/common/cards/render/Types';

describe('CardRenderTileComponent', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(CardRenderTileComponent, {
      ...globalConfig,
      props: {
        item: {
          is: 'tile',
          tile: TileType.CITY,
        },
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  const mount = (item: Partial<ICardRenderTile>) => shallowMount(CardRenderTileComponent, {
    ...globalConfig,
    props: {item: {is: 'tile', ...item} as ICardRenderTile},
  });

  it('shows a fan tile\'s adjacency bonus on every card', () => {
    const wrapper = mount({tile: TileType.HARBOR});
    expect(wrapper.findComponent(AdjacencyBonus).exists()).to.be.true;
    expect(wrapper.classes()).to.include('card-tile--adjacency');
  });

  it('shows the bonus of a tile that counts without Ares, even on a non-Ares render', () => {
    expect(mount({tile: TileType.GREAT_DAM}).findComponent(AdjacencyBonus).exists()).to.be.true;
  });

  it('keeps an Ares-only tile\'s bonus to its Ares card', () => {
    expect(mount({tile: TileType.OCEAN_FARM}).findComponent(AdjacencyBonus).exists()).to.be.false;
    expect(mount({tile: TileType.OCEAN_FARM, isAres: true}).findComponent(AdjacencyBonus).exists()).to.be.true;
  });

  it('shows no bonus for a plain tile', () => {
    const wrapper = mount({tile: TileType.CITY});
    expect(wrapper.findComponent(AdjacencyBonus).exists()).to.be.false;
    expect(wrapper.classes()).to.not.include('card-tile--adjacency');
  });

  it('shows an ocean postlude\'s bonus on its card', () => {
    expect(mount({tile: TileType.OCEAN, postlude: 'sea-orbiter'}).findComponent(AdjacencyBonus).exists()).to.be.true;
    expect(mount({tile: TileType.CITY, postlude: 'astro-university'}).findComponent(AdjacencyBonus).exists()).to.be.false;
  });
});
