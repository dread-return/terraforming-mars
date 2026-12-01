import {expect} from 'chai';
import {CapitalAresEverywhere as Capital} from '../../../src/server/cards/ares/AresEverywhere';
import {MedicalLab} from '../../../src/server/cards/base/MedicalLab';
import {testGame} from '../../TestingUtils';
import {cast} from '../../../src/common/utils/utils';

describe('MedicalLab', () => {
  it('Should play', () => {
    const card = new MedicalLab();
    const [/* game */, player] = testGame(1);
    cast(card.play(player), undefined);
    expect(player.production.megacredits).to.eq(0);
    player.playedCards.push(new Capital());
    card.play(player);
    expect(player.production.megacredits).to.eq(1);
    expect(card.getVictoryPoints(player)).to.eq(1);
  });
});
