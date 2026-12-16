<template>
  <div :class="tiles">
    <div v-if="symbols.length > 0" :class="symbols">
    </div>
    <AdjacencyBonus v-if="showAdjacency" :tileType="item.tile" :postlude="item.postlude" />
  </div>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {ICardRenderTile} from '@/common/cards/render/Types';
import {TileType} from '@/common/TileType';
import AdjacencyBonus from '@/client/components/AdjacencyBonus.vue';
import {ALWAYS_SHOWN_ADJACENCY_TILES, postludeAdjacencyIcons, tileAdjacencyIcons} from '@/common/boards/AdjacencyIcons';

type Classes = {
  // The tile div is used to display a full tile. If distinct version
  // of the tile appears for Ares it uses aresTile, otherwise it ses tile.
  tile?: string;
  aresTile?: string;

  // symbol is used for the inner div, and only used when the renderer isn't
  // going to show a whole tile, just a symbol on top of a tile template.
  symbol?: string;
}

const TILE_CLASSES: Record<TileType, Classes> = {
  [TileType.BIOFERTILIZER_FACILITY]: {
    aresTile: 'card-tile-biofertilizer-facility',
  },
  [TileType.CAPITAL]: {
    tile: 'card-tile-capital',
    aresTile: 'card-tile-capital-ares',
  },
  [TileType.COMMERCIAL_DISTRICT]: {
    aresTile: 'card-tile-commercial-district-ares',
    symbol: 'card-tile-symbol-commercial-district',
  },
  [TileType.DEIMOS_DOWN]: {
    aresTile: 'card-tile-deimos-down-ares',
    symbol: 'card-tile-symbol-deimos-down',
  },
  [TileType.GREAT_DAM]: {
    aresTile: 'card-tile-great-dam-ares',
    symbol: 'card-tile-symbol-great-dam',
  },
  [TileType.ECOLOGICAL_ZONE]: {
    aresTile: 'card-tile-ecological-zone-ares',
    symbol: 'card-tile-symbol-ecological-zone',
  },
  [TileType.INDUSTRIAL_CENTER]: {
    aresTile: 'card-tile-industrial-center-ares',
    symbol: 'card-tile-symbol-industrial-center',
  },
  [TileType.LAVA_FLOWS]: {
    aresTile: 'card-tile-lava-flows-ares',
    symbol: 'card-tile-symbol-lava-flows',
  },
  [TileType.LUNA_TRADE_STATION]: {
    symbol: 'card-tile-symbol-luna-trade-station',
  },
  [TileType.LUNA_MINING_HUB]: {
    symbol: 'card-tile-symbol-luna-mining-hub',
  },
  [TileType.LUNA_TRAIN_STATION]: {
    symbol: 'card-tile-symbol-luna-train-station',
  },
  [TileType.LUNAR_MINE_URBANIZATION]: {
    symbol: 'card-tile-symbol-lunar-mine-urbanization',
  },
  [TileType.MAGNETIC_FIELD_GENERATORS]: {
    aresTile: 'card-tile-magnetic-field-generators-ares',
    symbol: 'card-tile-symbol-magnetic-field-generators',
  },
  [TileType.METALLIC_ASTEROID]: {
    aresTile: 'card-tile-metallic-asteroid',
  },
  [TileType.MINING_AREA]: {
    symbol: 'card-tile-symbol-mining',
  },
  [TileType.MINING_RIGHTS]: {
    symbol: 'card-tile-symbol-mining',
  },
  [TileType.MINING_STEEL_BONUS]: {
    tile: 'card-tile-mining-steel',
  },
  [TileType.MINING_TITANIUM_BONUS]: {
    tile: 'card-tile-mining-titanium',
  },
  [TileType.MOHOLE_AREA]: {
    aresTile: 'card-tile-mohole-area-ares',
    symbol: 'card-tile-symbol-mohole-area',
  },
  [TileType.MOON_MINE]: {
    tile: 'card-tile-lunar-mine',
  },
  [TileType.MOON_HABITAT]: {
    tile: 'card-tile-lunar-habitat',
  },
  [TileType.MOON_ROAD]: {
    tile: 'card-tile-lunar-road',
  },
  [TileType.NATURAL_PRESERVE]: {
    aresTile: 'card-tile-natural-preserve-ares',
    symbol: 'card-tile-symbol-natural-preserve',
  },
  [TileType.NUCLEAR_ZONE]: {
    aresTile: 'card-tile-nuclear-zone-ares',
    symbol: 'card-tile-symbol-nuclear-zone',
  },
  [TileType.OCEAN_CITY]: {
    tile: 'card-tile-ocean-city',
  },
  [TileType.OCEAN_FARM]: {
    tile: 'card-tile-ocean-farm',
  },
  [TileType.OCEAN_SANCTUARY]: {
    tile: 'card-tile-ocean-sanctuary',
  },
  [TileType.RESTRICTED_AREA]: {
    aresTile: 'card-tile-restricted-area-ares',
    symbol: 'card-tile-symbol-restricted-area',
  },
  [TileType.SOLAR_FARM]: {
    tile: 'card-tile-solar-farm',
  },
  [TileType.WETLANDS]: {
    tile: 'card-tile-wetlands',
  },
  [TileType.CRASHLANDING]: {
    tile: 'card-tile-crashlanding',
  },
  [TileType.MAN_MADE_VOLCANO]: {
    tile: 'card-tile-man-made-volcano',
  },
  [TileType.GREENERY]: {},
  [TileType.OCEAN]: {},
  [TileType.CITY]: {},
  [TileType.DUST_STORM_MILD]: {},
  [TileType.DUST_STORM_SEVERE]: {},
  [TileType.EROSION_MILD]: {},
  [TileType.EROSION_SEVERE]: {},
  [TileType.RED_CITY]: {}, // This isn't shown on a card
  [TileType._DEPRECATED_MARTIAN_NATURE_WONDERS]: {}, // This isn't shown on a card
  [TileType.MARS_NOMADS]: {}, // This isn't shown on a card
  [TileType._DEPRECATED_REY_SKYWALKER]: {}, // This isn't shown on a card
  [TileType.NEW_HOLLAND]: {
    tile: 'card-tile-new-holland',
  },
  [TileType.NEURAL_INSTANCE]: {
    tile: 'card-tile-neural-instance',
  },
  [TileType.SUBURBS]: {
    tile: 'card-tile-ra-suburbs',
  },
  [TileType.HARBOR]: {
    tile: 'card-tile-ra-harbor',
  },
  [TileType.METROPOLIS]: {
    tile: 'card-tile-ra-metropolis',
  },
  [TileType.PARADISE_CITY]: {
    tile: 'card-tile-ra-paradise',
  },
  [TileType.ANIMAL_DOME]: {
    tile: 'card-tile-ra-animal-dome',
  },
  [TileType.BIOLOGICAL_DOME]: {
    tile: 'card-tile-ra-biological-dome',
  },
  [TileType.PUMPING_HUB]: {
    tile: 'card-tile-ra-pumping-hub',
  },
  [TileType.SEDIMENT]: {
    tile: 'card-tile-ra-sediment',
  },
  [TileType.INVAK_CITY]: {
    tile: 'card-tile-im-invak-city',
  },
  [TileType.EVACUATION_ZONE]: {
    tile: 'card-tile-nu-evacuation-zone',
  },
  [TileType.RADIOACTIVE_DEFLUX]: {
    tile: 'card-tile-nu-radioactive-deflux',
  },
  [TileType.ESOTERIC_COMMUNITY]: {
    tile: 'card-tile-nu-esoteric-community',
  },
  [TileType.VENUS_FLOATING_ARRAY]: {
    tile: 'card-tile-venus-floating-array',
  },
  [TileType.VENUS_GAS_MINE]: {
    tile: 'card-tile-venus-gas-mine',
  },
  [TileType.VENUS_HABITAT]: {
    tile: 'card-tile-venus-habitat',
  },
  [TileType.MENAGERIE]: {
    tile: 'card-tile-vp-menagerie',
  },
  [TileType.FLOWSTONE_CAVE]: {
    tile: 'card-tile-et-flowstone-cave',
  },
  [TileType.GLACIER]: {
    tile: 'card-tile-et-glacier',
  },
  [TileType.GROUND_ZERO]: {
    tile: 'card-tile-et-ground-zero',
  },
  [TileType.INDUSTRY_MONEY]: {
    tile: 'card-tile-industry-money',
  },
  [TileType.INDUSTRY_HEAT]: {
    tile: 'card-tile-industry-heat',
  },
  [TileType.INDUSTRY_ENERGY]: {
    tile: 'card-tile-industry-energy',
  },
  [TileType.INDUSTRY_STEEL]: {
    tile: 'card-tile-industry-steel',
  },
  [TileType.INDUSTRY_PLANT]: {
    tile: 'card-tile-industry-plant',
  },
  [TileType.INDUSTRY_TITANIUM]: {
    tile: 'card-tile-industry-titanium',
  },
  [TileType.INDUSTRY_RANDOM]: {
    tile: 'card-tile-industry-random',
  },
  [TileType.DOME]: {
    tile: 'card-tile-dome',
  },
  [TileType.WILDERNESS]: {
    tile: 'card-tile-wilderness',
  },
  [TileType.BOREHOLES]: {
    tile: 'card-tile-boreholes',
  },
  [TileType.FARM]: {
    tile: 'card-tile-epic-farm',
  },
  [TileType.NOMAD_CITY]: {
    tile: 'card-tile-epic-nomad-city',
  },
  [TileType.OBSERVATORY_CITY]: {
    tile: 'card-tile-epic-observatory-city',
  },
  [TileType.THOLUS_METROPOLIS]: {
    tile: 'card-tile-epic-tholus-metropolis',
  },
  [TileType.THOLUS_MEGALOPOLIS]: {
    tile: 'card-tile-epic-tholus-megalopolis',
  },
  [TileType.TOWN]: {
    tile: 'card-tile-town',
  },
  // Babylonia's greenery on an ocean uses the Wetlands art.
  [TileType.OCEAN_GREENERY]: {
    tile: 'card-tile-wetlands',
  },
};

export default defineComponent({
  name: 'CardRenderTileComponent',
  props: {
    item: {
      type: Object as () => ICardRenderTile,
      required: true,
    },
  },
  components: {
    AdjacencyBonus,
  },
  computed: {
    // The tile's adjacency bonus goes at the bottom of the hex, Ares style. Ares-only tiles show it on their
    // Ares cards; every other tile with a bonus (or a cost) shows it everywhere, since it counts in every game.
    showAdjacency(): boolean {
      if (this.item.postlude !== undefined) {
        return postludeAdjacencyIcons(this.item.postlude) !== undefined;
      }
      if (tileAdjacencyIcons(this.item.tile) === undefined) {
        return false;
      }
      return this.item.isAres === true || ALWAYS_SHOWN_ADJACENCY_TILES.has(this.item.tile);
    },
    tiles(): ReadonlyArray<string> {
      // A postlude's card shows the postlude's own board tile.
      if (this.item.postlude !== undefined) {
        const classes = ['card-tile', 'card-tile-postlude', 'board-space-tile--postlude-' + this.item.postlude];
        if (this.showAdjacency) {
          classes.push('card-tile--adjacency');
        }
        return classes;
      }
      const classes: string[] = ['card-tile'];
      if (this.showAdjacency) {
        classes.push('card-tile--adjacency');
      }
      if (this.item.hasSymbol) {
        classes.push('card-tile-canvas');
      }
      const symbolClass = TILE_CLASSES[this.item.tile];
      if (this.item.isAres && symbolClass.aresTile !== undefined) {
        classes.push(symbolClass.aresTile);
      } else if (symbolClass.tile !== undefined) {
        classes.push(symbolClass.tile);
      }
      return classes;
    },
    // Symbols for tiles go on top of the tile canvas
    symbols(): ReadonlyArray<string> {
      if (this.item.hasSymbol) {
        const symbolClass = TILE_CLASSES[this.item.tile];
        if (symbolClass.symbol !== undefined) {
          return ['card-tile-symbol', symbolClass.symbol];
        }
      }
      return [];
    },
  },
});

</script>

