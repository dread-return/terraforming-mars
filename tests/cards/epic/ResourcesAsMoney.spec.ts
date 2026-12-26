import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {Payment} from '@/common/inputs/Payment';
import {Phase} from '@/common/Phase';
import {TileType} from '@/common/TileType';
import {cast} from '@/common/utils/utils';
import {IGame} from '@/server/IGame';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {Algae} from '@/server/cards/base/Algae';
import {Birds} from '@/server/cards/base/Birds';
import {Fish} from '@/server/cards/base/Fish';
import {ImportedHydrogen} from '@/server/cards/base/ImportedHydrogen';
import {MicroMills} from '@/server/cards/base/MicroMills';
import {NitrophilicMoss} from '@/server/cards/base/NitrophilicMoss';
import {Pets} from '@/server/cards/base/Pets';
import {PowerPlantStandardProject} from '@/server/cards/base/standardProjects/PowerPlantStandardProject';
import {BioengineeringEnclosure} from '@/server/cards/ares/BioengineeringEnclosure';
import {Arboralists} from '@/server/cards/epic/Arboralists';
import {Arc} from '@/server/cards/epic/Arc';
import {ColdFusion} from '@/server/cards/epic/ColdFusion';
import {ELM} from '@/server/cards/epic/ELM';
import {EpicHooks} from '@/server/cards/epic/EpicHooks';
import {LeMartian} from '@/server/cards/epic/LeMartian';
import {MartianLumber} from '@/server/cards/epic/MartianLumber';
import {OmniDroneLabs} from '@/server/cards/epic/OmniDroneLabs';
import {ResourcesAsMoney} from '@/server/cards/epic/ResourcesAsMoney';
import {Tron} from '@/server/cards/epic/Tron';
import {SelectPaymentDeferred} from '@/server/deferredActions/SelectPaymentDeferred';
import {SelectAmount} from '@/server/inputs/SelectAmount';
import {SelectCard} from '@/server/inputs/SelectCard';
import {SelectPayment} from '@/server/inputs/SelectPayment';
import {SelectProjectCardToPlay} from '@/server/inputs/SelectProjectCardToPlay';
import {SelectStandardProjectToPlay} from '@/server/inputs/SelectStandardProjectToPlay';
import {testGame} from '../../TestGame';
import {runAllActions, setOxygenLevel} from '../../TestingUtils';
import {TestPlayer} from '../../TestPlayer';

function withCorp(...corps: Array<ICorporationCard>): [IGame, TestPlayer] {
  const [game, player] = testGame(2);
  for (const corp of corps) {
    player.playCorporationCard(corp);
    runAllActions(game);
  }
  game.phase = Phase.ACTION;
  player.popWaitingFor();
  player.megaCredits = 0;
  player.plants = 0;
  player.energy = 0;
  return [game, player];
}

/** An ARC corporation with animals on `greeneries` greeneries. */
function populatedArc(game: IGame, player: TestPlayer, arc: Arc, greeneries: number) {
  const spaces = game.board.getAvailableSpacesOnLand(player).slice(0, greeneries);
  for (const space of spaces) {
    game.simpleAddTile(player, space, {tileType: TileType.GREENERY});
  }
  arc.data.tiles = spaces.map((space) => space.id);
}

describe('ResourcesAsMoney', () => {
  it('Le Martian: plants and animals pay for a card, without converting them first', () => {
    const [game, player] = withCorp(new LeMartian());
    const birds = new Birds();
    player.playedCards.push(birds);
    birds.resourceCount = 2;
    player.plants = 2;
    const card = new ImportedHydrogen(); // 16 M€
    player.cardsInHand = [card];
    player.megaCredits = 5;
    expect(player.canPlay(card)).is.false; // 5 + 2x2 + 2x3 = 15
    player.megaCredits = 6;
    expect(player.canPlay(card)).is.true;

    const input = new SelectProjectCardToPlay(player, [card]);
    const payment = {...Payment.of({megacredits: 6, plants: 2, leMartianAnimals: 2})};
    expect(() => input.process({type: 'projectCard', card: card.name, payment: {...payment, plants: 1}})).to.throw(/Did not spend enough/);
    expect(() => input.process({type: 'projectCard', card: card.name, payment: {...payment, leMartianAnimals: 3}})).to.throw(/do not have that many/);
    input.process({type: 'projectCard', card: card.name, payment});
    runAllActions(game);

    expect(player.megaCredits).eq(0);
    expect(player.plants).eq(0);
    expect(birds.resourceCount).eq(0);
    expect(player.playedCards.has(card.name)).is.true;
  });

  it('Le Martian: the player picks which cards the animals come from', () => {
    const [game, player] = withCorp(new LeMartian());
    const birds = new Birds();
    const fish = new Fish();
    player.playedCards.push(birds, fish);
    birds.resourceCount = 2;
    fish.resourceCount = 3;

    player.pay(Payment.of({leMartianAnimals: 4}));
    runAllActions(game);
    const first = cast(player.popWaitingFor(), SelectCard);
    expect(first.cards).has.members([birds, fish]);
    const amount = cast(first.cb([fish]), SelectAmount);
    expect([amount.min, amount.max]).deep.eq([2, 3]);
    // Birds is the only card left, so it isn't asked about.
    expect(amount.cb(3)).is.undefined;
    expect(birds.resourceCount).eq(1);
    expect(fish.resourceCount).eq(0);
  });

  it('Le Martian: animals that may not be removed (Pets) do not pay', () => {
    const [, player] = withCorp(new LeMartian());
    const pets = new Pets();
    const enclosure = new BioengineeringEnclosure();
    player.playedCards.push(pets, enclosure);
    pets.resourceCount = 3;
    enclosure.resourceCount = 2;
    expect(ResourcesAsMoney.of(player)).deep.eq({leMartianAnimals: {count: 2, value: 3}});
    expect(ResourcesAsMoney.cardResourceValue(player, pets)).eq(0);
  });

  it('Le Martian: plants and animals pay for standard projects', () => {
    const [, player] = withCorp(new LeMartian());
    const birds = new Birds();
    player.playedCards.push(birds);
    birds.resourceCount = 1;
    player.plants = 4;
    const project = new PowerPlantStandardProject(); // 11 M€
    expect(project.canAct(player)).is.true;
    const input = new SelectStandardProjectToPlay(player, [project]);
    input.process({type: 'projectCard', card: project.name, payment: Payment.of({plants: 4, leMartianAnimals: 1})});
    expect(player.plants).eq(0);
    expect(birds.resourceCount).eq(0);
    expect(player.production.energy).eq(1);
  });

  for (const run of [
    {name: 'Le Martian plants', corp: () => new LeMartian(), plants: 3, resources: 0, expected: {plants: {count: 3, value: 2}}, payment: {plants: 3}},
    {name: 'Arboralists plants', corp: () => new Arboralists(), plants: 6, resources: 0, expected: {plants: {count: 6, value: 1}}, payment: {plants: 6}},
    {name: 'ELM influence', corp: () => new ELM(), plants: 0, resources: 3, expected: {elmInfluence: {count: 3, value: 2}}, payment: {elmInfluence: 3}},
    {name: 'TRON administration', corp: () => new Tron(), plants: 0, resources: 3, expected: {tronAdministration: {count: 3, value: 2}}, payment: {tronAdministration: 3}},
  ] as const) {
    it('Pays for anything: ' + run.name, () => {
      const corp = run.corp();
      const [game, player] = withCorp(corp);
      player.plants = run.plants;
      corp.resourceCount = run.resources;
      expect(ResourcesAsMoney.of(player)).deep.eq(run.expected);
      expect(player.spendableMegacredits()).eq(6);
      expect(player.canAfford(6)).is.true;
      expect(player.canAfford(7)).is.false;

      let paid = false;
      game.defer(new SelectPaymentDeferred(player, 6)).andThen(() => {
        paid = true;
      });
      runAllActions(game);
      const input = cast(player.popWaitingFor(), SelectPayment);
      expect(input.toModel(player).moneyResources).deep.eq(run.expected);
      input.process({type: 'payment', payment: Payment.of(run.payment)}, player);
      expect(paid).is.true;
      expect(player.spendableMegacredits()).eq(0);
      expect(EpicHooks.freeActionOption(player)).is.undefined;
    });
  }

  it('Cold Fusion: energy pays for anything, and can still be sold', () => {
    const [, player] = withCorp(new ColdFusion());
    player.energy = 5;
    expect(player.canAfford(5)).is.true;
    expect(player.canAfford(6)).is.false;
    expect(EpicHooks.freeActionOption(player)).is.not.undefined;
  });

  it('ARC: its animals are worth 1 M€ per populated greenery', () => {
    const arc = new Arc();
    const [game, player] = withCorp(arc);
    arc.resourceCount = 3;
    expect(player.canAfford(1)).is.false;
    populatedArc(game, player, arc, 2);
    expect(ResourcesAsMoney.of(player)).deep.eq({arcAnimals: {count: 3, value: 2}});
    player.pay(Payment.of({arcAnimals: 2}));
    expect(arc.resourceCount).eq(1);
  });

  for (const run of [
    {greeneries: 3, expected: {leMartianAnimals: {count: 3, value: 3}}},
    {greeneries: 4, expected: {arcAnimals: {count: 2, value: 4}, leMartianAnimals: {count: 1, value: 3}}},
  ] as const) {
    it('ARC merged with Le Martian never counts an animal twice ' + JSON.stringify(run), () => {
      const arc = new Arc();
      const [game, player] = withCorp(arc, new LeMartian());
      player.plants = 0;
      const birds = new Birds();
      player.playedCards.push(birds);
      birds.resourceCount = 1;
      arc.resourceCount = 2;
      populatedArc(game, player, arc, run.greeneries);
      expect(ResourcesAsMoney.of(player)).deep.eq(run.expected);
    });
  }

  it('OmniDrone Labs merged with Le Martian never counts an animal twice', () => {
    const omniDrone = new OmniDroneLabs();
    const [, player] = withCorp(omniDrone, new LeMartian());
    player.plants = 0;
    omniDrone.resourceCount = 2;
    expect(ResourcesAsMoney.of(player)).deep.eq({leMartianAnimals: {count: 2, value: 3}});
    expect(player.getSpendable('epicResources')).eq(0);
  });

  it('Plants keep the best value that applies to the card', () => {
    const [, player] = withCorp(new MartianLumber(), new Arboralists());
    player.plants = 3;
    const payment = Payment.of({plants: 3});
    expect(player.payingAmount(payment, player.paymentOptionsForCard(new MicroMills()))).eq(3);
    const building = player.game.projectDeck.drawPile.find((c) => c.tags.includes('building' as never))!;
    expect(player.payingAmount(payment, player.paymentOptionsForCard(building))).eq(6);
  });

  it('Plants a card makes you lose are kept back', () => {
    const [, player] = withCorp(new LeMartian());
    const moss = new NitrophilicMoss(); // 8 M€, lose 2 plants
    player.cardsInHand = [moss];
    player.game.board.getAvailableSpacesForOcean(player).slice(0, 3).forEach((s) => player.game.simpleAddTile(player, s, {tileType: TileType.OCEAN}));
    player.plants = 5;
    expect(player.canPlay(moss)).is.false;
    player.plants = 6;
    expect(player.canPlay(moss)).is.true;
    const input = new SelectProjectCardToPlay(player, [moss]);
    expect(() => input.process({type: 'projectCard', card: moss.name, payment: Payment.of({plants: 5})})).to.throw(/2 units of plants must be reserved/);
    input.process({type: 'projectCard', card: moss.name, payment: Payment.of({plants: 4})});
    expect(player.plants).eq(0);
  });

  it('Animals that a card uses up from Aeron Genomics cannot also pay for it', () => {
    const [, player] = withCorp(new LeMartian());
    const birds = new Birds();
    player.playedCards.push(birds);
    birds.resourceCount = 4;
    const algae = new Algae(); // 10 M€
    setOxygenLevel(player.game, 0);
    algae.additionalProjectCosts = {aeronGenomicsResources: 1};
    expect(() => player.checkPaymentAndPlayCard(algae, Payment.of({leMartianAnimals: 4}))).to.throw(/needs some of them/);
    expect(player.playedCards.has(CardName.ALGAE)).is.false;
  });
});
