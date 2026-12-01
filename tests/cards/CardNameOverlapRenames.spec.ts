import {expect} from 'chai';
import {CardName} from '../../src/common/cards/CardName';
import {cardsFromJSON, newCard} from '../../src/server/createCard';

// Card name overlap review (2026-12-01): saved games that hold a card under its old name still load it.
describe('CardNameOverlapRenames', () => {
  const cases: Array<[string, CardName]> = [
    ['Mineral Depot', CardName.MINERAL_DEPOT],
    ['Asteroid Mining:mvm', CardName.ASTEROID_MINING_MVM],
    ['Steel Industries', CardName.STEEL_INDUSTRIES],
    ['Radioactive Deflux', CardName.RADIOACTIVE_DEFLUX],
  ];
  for (const [old, current] of cases) {
    it(`loads '${old}' as ${current}`, () => {
      expect(newCard(old as CardName).name).to.equal(current);
      expect(cardsFromJSON([old as CardName]).map((c) => c.name)).deep.eq([current]);
    });
  }

  it(`loads the corporation 'Red Ship' as ${CardName.RED_SHIP}`, () => {
    expect(newCard('Red Ship' as CardName).name).to.equal(CardName.RED_SHIP);
  });

  it('old names that are still other cards are not touched', () => {
    expect(newCard(CardName.ASTEROID_MINING).name).to.equal('Asteroid Mining');
    expect(newCard(CardName.NEW_HORIZONS).name).to.equal('New Horizons');
    expect(newCard(CardName.RED_SHIPS).name).to.equal('Red Ships');
  });
});
