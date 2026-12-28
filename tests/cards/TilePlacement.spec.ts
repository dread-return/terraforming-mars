import {expect} from 'chai';
import {ALL_MODULE_MANIFESTS} from '@/server/cards/AllManifests';
import {CardManifest} from '@/server/cards/ModuleManifest';
import {PlacementKind, TilePlacement} from '@/server/cards/TilePlacement';
import {ProxyCard} from '@/server/cards/ProxyCard';
import {ICard} from '@/server/cards/ICard';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {newCard} from '@/server/createCard';

const PLACES: ReadonlyArray<[PlacementKind, RegExp]> = [
  ['greenery', /\bplac(e|ing) ((a|an|\d) )?greener(y|ies)\b/i],
  ['ocean', /\bplac(e|ing) ((a|an|\d) )?(connected )?oceans?\b/i],
  ['city', /\bplac(e|ing) ((a|an|\d) )?(city|cities)\b/i],
  ['colony', /\bplac(e|ing) ((a|an|\d) )?colon(y|ies)\b/i],
];

/** Cards that only talk about placing something. */
const ONLY_MENTIONED: ReadonlyArray<CardName> = [
  CardName.ECOPLANTS,
  CardName.SEDIMENTARY_ROCKS,
  CardName.SOIL_ENRICHMENT_LAB,
  CardName.WATER_RETAINERS,
];

/** Acts aren't bought and infrastructure only reacts to tiles. */
const SKIPPED_TYPES: ReadonlyArray<CardType> = [CardType.ACT, CardType.INFRASTRUCTURE];

/** Everything written on the card, without what triggers its effects. */
function cardText(card: ICard): string {
  const description = card.metadata.description;
  const texts = [typeof description === 'string' ? description : description?.text ?? ''];
  JSON.stringify(card.metadata.renderData ?? {}, (_key, value) => {
    if (typeof value === 'string') {
      texts.push(value);
    }
    return value;
  });
  return texts.join('. ').replace(/\b(when|whenever|after|if|requires)\b[^,.:]*[,.:]/gi, '');
}

describe('TilePlacement', () => {
  for (const run of [
    {cardName: CardName.PLANTATION, expected: 'greenery'},
    {cardName: CardName.SLOW_GROWTH_PLANTATION, expected: 'greenery'}, // One of its two actions
    {cardName: CardName.SYNTHETIC_GARGANTUA_TREES, expected: 'greenery'}, // Action
    {cardName: CardName.GUERILLA_ECOLOGISTS, expected: 'greenery'}, // Custom code
    {cardName: CardName.WETLANDS, expected: 'greenery'},
    {cardName: CardName.WETLANDS, expected: 'ocean'},
    {cardName: CardName.AQUIFER_PUMPING, expected: 'ocean'}, // Action
    {cardName: CardName.FLOODING, expected: 'ocean'}, // Custom code
    {cardName: CardName.EXTRAPLANETARY_URBANIZATOR, expected: 'city'}, // Action
    {cardName: CardName.NOCTIS_CITY, expected: 'city'}, // Custom code
    {cardName: CardName.CAPITAL, expected: 'city'}, // Special tile that is a city
    {cardName: CardName.NUCLEAR_ZONE, expected: 'special'},
    {cardName: CardName.SOLAR_FARM, expected: 'special'}, // Custom code
    {cardName: CardName.ANIMAL_FARM, expected: 'special'}, // Postlude
    {cardName: CardName.MARE_NUBIUM_MINE, expected: 'moon'},
    {cardName: CardName.PIONEER_SETTLEMENT, expected: 'colony'}, // Custom code
  ] as const) {
    it('places ' + JSON.stringify(run), () => {
      expect(TilePlacement.places(newCard(run.cardName), run.expected)).is.true;
    });
  }

  it('leaves out cards that only react to tiles', () => {
    for (const cardName of [CardName.HERBIVORES, CardName.ARCTIC_ALGAE, CardName.WATER_RETAINERS, CardName.ECOPLANTS]) {
      expect(TilePlacement.placesTile(newCard(cardName)), cardName).is.false;
    }
  });

  it('knows every project card whose text says it places something', () => {
    const missed: Array<string> = [];
    for (const manifest of ALL_MODULE_MANIFESTS) {
      for (const factory of CardManifest.values(manifest.projectCards)) {
        const card = new factory.Factory();
        if (card instanceof ProxyCard || SKIPPED_TYPES.includes(card.type) || ONLY_MENTIONED.includes(card.name)) {
          continue;
        }
        const text = cardText(card);
        for (const [kind, pattern] of PLACES) {
          if (pattern.test(text) && !TilePlacement.places(card, kind)) {
            missed.push(`${card.name}: ${kind}`);
          }
        }
      }
    }
    expect(missed).deep.eq([]);
  });
});
