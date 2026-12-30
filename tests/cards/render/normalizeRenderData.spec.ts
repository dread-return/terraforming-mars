import {expect} from 'chai';
import {CardRenderer} from '../../../src/server/cards/render/CardRenderer';
import {normalizeRenderData} from '../../../src/server/cards/render/normalizeRenderData';
import {ICardRenderItem, ICardRenderProductionBox, ICardRenderRoot, ICardRenderSymbol, ItemType} from '../../../src/common/cards/render/Types';
import {Tag} from '../../../src/common/cards/Tag';

/** A short text picture of a row: icons by type, symbols by sign, boxes as [..|..]. */
function show(row: Array<ItemType>): string {
  return row.map((x) => {
    if (typeof x === 'string' || x === undefined) {
      return '';
    }
    if (x.is === 'symbol') {
      const symbol = x as ICardRenderSymbol;
      return symbol.type === 'nbsp' ? '_' : symbol.type;
    }
    if (x.is === 'production-box') {
      return '[' + (x as ICardRenderProductionBox).rows.map(show).join('|') + ']';
    }
    if (x.is === 'item') {
      const item = x as ICardRenderItem;
      const amount = item.amount !== undefined && item.amount !== 1 ? String(item.amount) : '';
      return (item.showDigit ? '#' : '') + item.type + amount + (item.tag ? ':' + item.tag : '');
    }
    return x.is;
  }).filter((s) => s !== '').join(' ');
}

function normalize(root: ICardRenderRoot, options = {}): Array<string> {
  return normalizeRenderData(root, options).rows.map(show);
}

describe('normalizeRenderData', () => {
  it('puts production in board order, decreases first, increases on their own line', () => {
    const root = CardRenderer.builder((b) => b.production((pb) => pb.minus().heat(1).energy(1).br.plus().plants(1).megacredits(2)));
    expect(normalize(root)).deep.eq(['[- energy heat|+ megacredits2 plants]']);
  });

  it('wraps a one-line box with a decrease and increases (Society Support)', () => {
    const root = CardRenderer.builder((b) => b.production((pb) => pb.megacredits(-1).plants(1).br.energy(1).heat(1)));
    expect(normalize(root)).deep.eq(['[- megacredits|+ plants energy heat]']);
  });

  it('uses the card\'s real production to read a one-line box', () => {
    const root = CardRenderer.builder((b) => b.production((pb) => pb.energy(-1).megacredits(2)));
    expect(normalize(root, {production: {energy: -1, megacredits: 2}})).deep.eq(['[- energy|+ megacredits2]']);
  });

  it('draws 4 or more of the same icon as a number', () => {
    const root = CardRenderer.builder((b) => b.titanium(3).br.steel(4).br.production((pb) => pb.energy(1).energy(1).energy(1).energy(1)));
    expect(normalize(root)).deep.eq(['[#energy4]', 'titanium3', '#steel4']);
  });

  it('moves a "per X" into the production box', () => {
    const root = CardRenderer.builder((b) => b.production((pb) => pb.megacredits(1)).slash().tag(Tag.JOVIAN));
    expect(normalize(root)).deep.eq(['[megacredits / tag:jovian]']);
  });

  it('gives each icon its own "per X" line', () => {
    const root = CardRenderer.builder((b) => b.production((pb) => pb.energy(1).megacredits(1)).slash().city());
    expect(normalize(root)).deep.eq(['[megacredits / city|energy / city]']);
  });

  it('orders a row: tile, global parameter, production, resources', () => {
    const root = CardRenderer.builder((b) => b.plants(3).production((pb) => pb.megacredits(2)).temperature(1).city());
    expect(normalize(root)).deep.eq(['city temperature [megacredits2] plants3']);
  });

  it('keeps a corporation\'s starting M€ first', () => {
    const root = CardRenderer.builder((b) => b.br.megacredits(42).oceans(1));
    expect(normalize(root, {isCorporation: true})).deep.eq(['', 'megacredits42 oceans']);
  });

  it('puts a cost first and an attack last', () => {
    const root = CardRenderer.builder((b) => b.minus().plants(2, {all: true}).temperature(1).minus().titanium(1).steel(2));
    expect(normalize(root)).deep.eq(['- titanium temperature steel2 - plants2']);
  });

  it('leaves rows with other symbols alone', () => {
    const root = CardRenderer.builder((b) => b.plants(3).or().city());
    expect(normalize(root)).deep.eq(['plants3 OR city']);
  });

  it('keeps the icons below a line of words with the words (Lunar Security Stations)', () => {
    const root = CardRenderer.builder((b) => {
      b.text('Opponents may not remove your').br;
      b.steel(1).titanium(1).production((pb) => pb.steel(1).titanium(1)).br;
      b.moonLogisticRate();
    });
    expect(normalize(root)).deep.eq(['text', 'steel titanium [steel titanium]', 'moon-logistic-rate']);
  });
});
