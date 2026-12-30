import {expect} from 'chai';
import {ALL_MODULE_MANIFESTS} from '@/server/cards/AllManifests';
import {CardManifest} from '@/server/cards/ModuleManifest';
import {ProxyCard} from '@/server/cards/ProxyCard';
import {Sideralis} from '@/server/cards/solaris/Sideralis';
import {ICard} from '@/server/cards/ICard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderItemType} from '@/common/cards/render/CardRenderItemType';
import {CardRenderSymbolType} from '@/common/cards/render/CardRenderSymbolType';
import {ICardRenderItem, isICardRenderItem, isICardRenderProductionBox, isICardRenderRoot, isICardRenderSymbol, ItemType} from '@/common/cards/render/Types';
import {Units} from '@/common/Units';
import {TestPlayer} from '../TestPlayer';

type Rows = ReadonlyArray<ReadonlyArray<ItemType>>;
type Icon = {type: CardRenderItemType, lost: boolean};

/** The icons in `rows`, each read the way a player reads it: a minus holds until a plus, another symbol or the end of the line. */
function icons(rows: Rows): Array<Icon> {
  const found: Array<Icon> = [];
  for (const row of rows) {
    let minus = false;
    for (const item of row) {
      if (isICardRenderSymbol(item)) {
        // An asterisk belongs to the icon beside it.
        const separates = item.type !== CardRenderSymbolType.ASTERIX && item.type !== CardRenderSymbolType.NBSP;
        minus = item.type === CardRenderSymbolType.MINUS || (minus && !separates);
      } else if (isICardRenderItem(item) && item.anyPlayer !== true) {
        found.push({type: item.type, lost: minus || isNegative(item)});
      }
    }
  }
  return found;
}

function isNegative(item: ICardRenderItem): boolean {
  return (item.amount ?? 0) < 0 || item.text?.startsWith('-') === true;
}

function declaredProduction(card: ICard): Partial<Units> {
  if (card.productionBox !== undefined && card.productionBox.length === 0) {
    // These ignore the player.
    return card.productionBox(TestPlayer.BLUE.newPlayer());
  }
  const production = card.behavior?.production ?? {};
  return Object.fromEntries(Object.entries(production).filter(([_unit, amount]) => typeof amount === 'number'));
}

/** What the card gives when it is played, not counting production. */
function declaredGains(card: ICard): Set<CardRenderItemType> {
  const behavior = card.behavior ?? {};
  const gains = new Set<CardRenderItemType>();
  for (const [type, amount] of Object.entries({...behavior.stock, ...behavior.global})) {
    if (typeof amount !== 'number' || amount > 0) {
      gains.add(type as CardRenderItemType);
    }
  }
  const others = [
    [CardRenderItemType.TR, behavior.tr],
    [CardRenderItemType.CARDS, behavior.drawCard],
    [CardRenderItemType.OCEANS, behavior.ocean],
    [CardRenderItemType.CITY, behavior.city],
    [CardRenderItemType.GREENERY, behavior.greenery],
  ] as const;
  for (const [type, effect] of others) {
    if (effect !== undefined && !(typeof effect === 'number' && effect < 0)) {
      gains.add(type);
    }
  }
  return gains;
}

/** The icons on `card` that show a gain as a loss, or a loss as a gain. */
function wrongIcons(card: ICard): Array<string> {
  const renderData = card.metadata.renderData;
  const rows: Rows = isICardRenderRoot(renderData) ? renderData.rows : [];
  const wrong: Array<string> = [];

  const gains = declaredGains(card);
  const drawn = icons(rows);
  for (const {type, lost} of drawn) {
    if (lost && gains.has(type) && !drawn.some((icon) => icon.type === type && !icon.lost)) {
      wrong.push(`${type} is a gain`);
    }
  }

  const production = declaredProduction(card);
  const drawnProduction = rows.flat().filter(isICardRenderProductionBox).flatMap((box) => icons(box.rows));
  for (const {type, lost} of drawnProduction) {
    const amount = production[type as keyof Units] ?? 0;
    if (amount !== 0 && lost !== amount < 0) {
      wrong.push(`${type} production is a ${amount < 0 ? 'loss' : 'gain'}`);
    }
  }
  return wrong;
}

describe('CardIcons', () => {
  it('never draw a gain as a loss, or a loss as a gain', () => {
    const wrong: Partial<Record<CardName, Array<string>>> = {};
    for (const manifest of ALL_MODULE_MANIFESTS) {
      for (const cards of [manifest.projectCards, manifest.corporationCards, manifest.preludeCards, manifest.ceoCards]) {
        for (const factory of CardManifest.values(cards as typeof manifest.projectCards)) {
          const card = new factory.Factory();
          const found = card instanceof ProxyCard ? [] : wrongIcons(card);
          if (found.length > 0) {
            wrong[card.name] = found;
          }
        }
      }
    }
    expect(wrong).deep.eq({});
  });

  it('draw cities in space and on Venus with the off-world tile', () => {
    const wrong: Array<CardName> = [];
    for (const manifest of ALL_MODULE_MANIFESTS) {
      for (const factory of CardManifest.values(manifest.projectCards)) {
        const card = new factory.Factory();
        const {city, venusMap} = card.behavior ?? {};
        // Areas that aren't on Mars have ids that start with a c.
        const offWorld = city?.space?.startsWith('c') || venusMap?.city !== undefined;
        if (offWorld && !JSON.stringify(card.metadata.renderData).includes(`"${CardRenderItemType.OFF_WORLD_CITY}"`)) {
          wrong.push(card.name);
        }
      }
    }
    expect(wrong).deep.eq([]);
  });

  it('draws the points of Sideralis with the off-world tile', () => {
    expect(new Sideralis().metadata.victoryPoints).to.have.nested.property('item.type', CardRenderItemType.OFF_WORLD_CITY);
  });
});
