import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '@tests/client/components/getLocalVue';
import AdjacencyBonus from '@/client/components/AdjacencyBonus.vue';
import {TileType} from '@/common/TileType';
import {CardName} from '@/common/cards/CardName';

describe('AdjacencyBonus', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(AdjacencyBonus, {
      ...globalConfig,
      props: {
        tileType: TileType.GREAT_DAM,
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('renders no bonus icons for a tile type without an adjacency bonus', () => {
    const wrapper = shallowMount(AdjacencyBonus, {
      ...globalConfig,
      props: {
        tileType: TileType.GREENERY,
      },
    });
    expect(wrapper.findAll('i')).to.have.length(0);
  });

  const icons = (props: {tileType?: TileType, postlude?: string}) => {
    const wrapper = shallowMount(AdjacencyBonus, {...globalConfig, props});
    return wrapper.findAll('i').map((i) => i.classes().find((c) => c.startsWith('adjacency-bonus--')));
  };

  it('shows a fan tile\'s bonus (Pumping Hub: 2 energy)', () => {
    expect(icons({tileType: TileType.PUMPING_HUB})).deep.eq(['adjacency-bonus--energy', 'adjacency-bonus--energy']);
  });

  it('frames an adjacency cost in red', () => {
    const wrapper = shallowMount(AdjacencyBonus, {...globalConfig, props: {tileType: TileType.EVACUATION_ZONE}});
    expect(wrapper.classes()).to.include('adjacency-bonuses--cost');
    expect(icons({tileType: TileType.EVACUATION_ZONE})).deep.eq(['adjacency-bonus--plant', 'adjacency-bonus--microbe']);
    expect(shallowMount(AdjacencyBonus, {...globalConfig, props: {tileType: TileType.SUBURBS}}).classes()).to.not.include('adjacency-bonuses--cost');
  });

  it('shows a postlude\'s own bonus instead of its ocean\'s, by card name or slug', () => {
    expect(icons({tileType: TileType.OCEAN, postlude: CardName.MARINE_AQUARIUM})).deep.eq(['adjacency-bonus--animal']);
    expect(icons({tileType: TileType.OCEAN, postlude: 'underwater-resort'})).deep.eq(['adjacency-bonus--2mc']);
  });

  it('draws nothing for a postlude without a bonus', () => {
    const wrapper = shallowMount(AdjacencyBonus, {...globalConfig, props: {tileType: TileType.CITY, postlude: CardName.ASTRO_UNIVERSITY}});
    expect(wrapper.find('[data-test="adjacency-bonus"]').exists()).to.be.false;
  });
});
