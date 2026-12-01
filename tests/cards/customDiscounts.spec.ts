import {expect} from 'chai';
import {ALL_MODULE_MANIFESTS} from '../../src/server/cards/AllManifests';
import {CardManifest} from '../../src/server/cards/ModuleManifest';
import {Card} from '../../src/server/cards/Card';
import {ICard} from '../../src/server/cards/ICard';
import {CardName} from '../../src/common/cards/CardName';

// Cards with a custom getCardDiscount that the player overview shows.
const DISPLAYED: ReadonlyArray<CardName> = [
  // Shown on the cards-in-hand discount badge. See src/client/components/overview/discounts.ts
  CardName.CUTTING_EDGE_TECHNOLOGY,
  CardName.XAVIER,
  CardName.ADHAI_HIGH_ORBIT_CONSTRUCTIONS,
  // Shown on their tags. See src/server/models/ModelUtils.ts
  CardName.MARS_DIRECT,
  CardName.CRESCENT_RESEARCH_ASSOCIATION,
  // Epic Corporations: shown as an all-cards discount. See src/server/models/ModelUtils.ts
  CardName.SOVIET_MARS,
  // Epic Corporations: shown as an all-cards discount while its owner is chairman. See src/server/models/ModelUtils.ts
  CardName.POLITICORP,
];

// Cards with a custom getCardDiscount that the player overview intentionally does not show.
const NOT_DISPLAYED: ReadonlyArray<CardName> = [
  // French Open: one discount for science or plant cards (not per tag), or only this generation.
  CardName.GREENPOWER,
  CardName.INVESTMENT_IN_RESEARCH,
  // Only discounts the card played right after it.
  CardName.INDENTURED_WORKERS,
  CardName.CONSCRIPTION,
  CardName.ECCENTRIC_SPONSOR,
  // Only applies the generation its action is used.
  CardName.FLOYD,
  CardName.ROGERS,
  // The discount belongs to the cards it holds.
  CardName.SELF_REPLICATING_ROBOTS,
  CardName.ORGANIC_WASTE_RECYCLING,
  // Only applies to cards that place a greenery tile.
  CardName.ECOPLANTS,
  // Only applies to cards that place a greenery or an ocean tile.
  CardName.WATER_RETAINERS,
  // Nuclear: depends on the temperature, or on the card's tags (and adds a penalty).
  CardName.OCEANIC_ATOMIC_TESTS,
  CardName.ENERGY_BUDGET_CUTOFFS,
  // Nuclear: only the next card, only this generation, or only the card played right after it.
  CardName.CEO_HEART_ATTACK,
  CardName.NUCLEAR_MARTIAN_SUMMIT,
  CardName.EMF_CONNECTION,
  CardName.CALLISTO_FIELD_ARRAYS,
  // Eternity: only this generation, only right after the prelude, or depends on the card played.
  CardName.CRYPTO_PONZI_SCHEME,
  CardName.MARS_ROVER_EXPLORING_MISSION,
  // Retired (kept so saved games load): C.A.S.H. Co.
  CardName.CASH_CO,
  // Eternity: Greeting Card's discount only applies to the card it revealed, this generation.
  CardName.GREETING_CARD,
  // Mercury vs Mars: one discount for several tags (or for placing a colony), not per tag.
  CardName.BIOCOMPUTERS,
  CardName.GANYMEDIAN_ALLIANCE,
  // Epic Corporations: depends on the temperature, the card's tags or VP, or only this generation / the next card.
  CardName.BLIZZCORP,
  CardName.EARTH_FIRST,
  CardName.IMPERIO_SOLAR_MARCIANO,
  CardName.MARABOUT_SHIRITORI,
  CardName.OUROBOROS,
  CardName.TEO,
  CardName.TRUE_MARS_FOUNDATION,
  CardName.TWIN_CITIES_OF_HELIUM,
  CardName.CHANCE_SYNERGETICS,
  CardName.MEDIUM_GROUNDS,
  CardName.AETHER_VIAL,
  CardName.HARD_HAT_CONSTRUCTION,
  CardName.DISCOUNT_CONGLOMERATE,
  // Only space events, which a tag discount can't express.
  CardName.PALLAS,
  // Only cards that lower energy production.
  CardName.COLD_FUSION,
  // Only the cards hosted on it, like Self-Replicating Robots.
  CardName.TYRELL_CORPORATION,
];

describe('customDiscounts', () => {
  it('every card with a custom discount is either displayed or deliberately not displayed', () => {
    const found: Array<CardName> = [];
    for (const manifest of ALL_MODULE_MANIFESTS) {
      const manifests: Array<CardManifest<ICard>> = [
        manifest.projectCards,
        manifest.corporationCards,
        manifest.preludeCards,
        manifest.ceoCards,
        manifest.standardProjects,
        manifest.standardActions,
      ];
      for (const cardManifest of manifests) {
        for (const factory of CardManifest.values(cardManifest)) {
          const card = new factory.Factory();
          if (card.getCardDiscount !== undefined && card.getCardDiscount !== Card.prototype.getCardDiscount) {
            found.push(card.name);
          }
        }
      }
    }
    expect(found).to.have.members([...DISPLAYED, ...NOT_DISPLAYED]);
  });
});
