import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {cast} from '../../../src/common/utils/utils';
import {addCity, addGreenery, addOcean, churn, fakeCard, maxOutOceans, runAllActions, setTemperature} from '../../TestingUtils';
import {CardName} from '../../../src/common/cards/CardName';
import {CardType} from '../../../src/common/cards/CardType';
import {Tag} from '../../../src/common/cards/Tag';
import {TileType} from '../../../src/common/TileType';
import {FRENCH_OPEN_CARD_MANIFEST} from '../../../src/server/cards/frenchopen/FrenchOpenCardManifest';
import {OrOptions} from '../../../src/server/inputs/OrOptions';
import {SelectCard} from '../../../src/server/inputs/SelectCard';
import {SelectSpace} from '../../../src/server/inputs/SelectSpace';
import {SelectResource} from '../../../src/server/inputs/SelectResource';
import {SelectAmount} from '../../../src/server/inputs/SelectAmount';
import {SelectProjectCardToPlay} from '../../../src/server/inputs/SelectProjectCardToPlay';
import {ConvertHeat} from '../../../src/server/cards/base/standardActions/ConvertHeat';
import {ChooseCards} from '../../../src/server/deferredActions/ChooseCards';
import {Burners} from '../../../src/server/cards/frenchopen/Burners';
import {ProjectIncubator} from '../../../src/server/cards/frenchopen/ProjectIncubator';
import {Landscaper} from '../../../src/server/cards/frenchopen/Landscaper';
import {PlanningRestriction} from '../../../src/server/cards/frenchopen/PlanningRestriction';
import {BathsOfOlympus} from '../../../src/server/cards/frenchopen/BathsOfOlympus';
import {HydraulicCity} from '../../../src/server/cards/frenchopen/HydraulicCity';
import {MassiveEvaporation} from '../../../src/server/cards/frenchopen/MassiveEvaporation';
import {OptimizedIrrigation} from '../../../src/server/cards/frenchopen/OptimizedIrrigation';
import {HeatNetwork} from '../../../src/server/cards/frenchopen/HeatNetwork';
import {ShareholdersMeeting} from '../../../src/server/cards/frenchopen/ShareholdersMeeting';
import {PublicContractDistribution} from '../../../src/server/cards/frenchopen/PublicContractDistribution';
import {JouleEffect} from '../../../src/server/cards/frenchopen/JouleEffect';
import {InvestmentInResearch} from '../../../src/server/cards/frenchopen/InvestmentInResearch';
import {ShootingStarRain} from '../../../src/server/cards/frenchopen/ShootingStarRain';
import {Retroforming} from '../../../src/server/cards/frenchopen/Retroforming';
import {ResidenceTax} from '../../../src/server/cards/frenchopen/ResidenceTax';
import {Compromise} from '../../../src/server/cards/frenchopen/Compromise';
import {IndustrialEspionage} from '../../../src/server/cards/frenchopen/IndustrialEspionage';
import {IndustrialGenerators} from '../../../src/server/cards/frenchopen/IndustrialGenerators';
import {EbonyProject} from '../../../src/server/cards/frenchopen/EbonyProject';
import {CommercialProspecting} from '../../../src/server/cards/frenchopen/CommercialProspecting';
import {SecondChance} from '../../../src/server/cards/frenchopen/SecondChance';
import {Desertron} from '../../../src/server/cards/frenchopen/Desertron';
import {GreenPower} from '../../../src/server/cards/frenchopen/GreenPower';
import {ThievesGuild} from '../../../src/server/cards/frenchopen/ThievesGuild';
import {WorkersGuild} from '../../../src/server/cards/frenchopen/WorkersGuild';
import {Ludophiles} from '../../../src/server/cards/frenchopen/Ludophiles';
import {GreenSun} from '../../../src/server/cards/frenchopen/GreenSun';
import {WorldSeriesOfMars} from '../../../src/server/cards/frenchopen/WorldSeriesOfMars';
import {FrenchOpen} from '../../../src/server/cards/frenchopen/FrenchOpen';
import {RoverConstruction} from '../../../src/server/cards/base/RoverConstruction';
import {EarthCatapult} from '../../../src/server/cards/base/EarthCatapult';
import {PointLuna} from '../../../src/server/cards/prelude/PointLuna';
import {Helion} from '../../../src/server/cards/corporation/Helion';
import {Research} from '../../../src/server/cards/base/Research';
import {Payment} from '../../../src/common/inputs/Payment';
import {SpaceType} from '../../../src/common/boards/SpaceType';
import {newPrelude} from '../../../src/server/createCard';
import {GameCards} from '../../../src/server/GameCards';
import {SelectResources} from '../../../src/server/inputs/SelectResources';

describe('French Open', () => {
  describe('manifest', () => {
    const projectNames = new Set<string>(Object.keys(FRENCH_OPEN_CARD_MANIFEST.projectCards));

    it('has 16 project cards, 7 preludes and 7 corporations', () => {
      expect(projectNames.size).eq(16);
      expect(Object.keys(FRENCH_OPEN_CARD_MANIFEST.preludeCards)).has.length(7);
      expect(Object.keys(FRENCH_OPEN_CARD_MANIFEST.corporationCards)).has.length(7);
    });

    it('has 5 blue, 5 green and 6 red cards', () => {
      const types = [...projectNames].map((name) => new (FRENCH_OPEN_CARD_MANIFEST.projectCards[name as CardName]!.Factory)().type);
      expect(types.filter((t) => t === CardType.ACTIVE)).has.length(5);
      expect(types.filter((t) => t === CardType.AUTOMATED)).has.length(5);
      expect(types.filter((t) => t === CardType.EVENT)).has.length(6);
    });

    it('joins the deck only when ticked', () => {
      const inDeck = (game: ReturnType<typeof testGame>[0]) =>
        [...game.projectDeck.drawPile, ...game.players.flatMap((p) => p.dealtProjectCards)].filter((c) => projectNames.has(c.name));
      expect(inDeck(testGame(2)[0])).has.length(0);
      expect(inDeck(testGame(2, {frenchOpenExpansion: true})[0])).has.length(16);
    });

    it('First Colony needs Colonies; the preludes need Prelude', () => {
      const preludes = (game: ReturnType<typeof testGame>[0]) => new GameCards(game.gameOptions).getPreludeCards().map((c) => c.name);
      const withoutColonies = preludes(testGame(2, {frenchOpenExpansion: true, preludeExtension: true})[0]);
      expect(withoutColonies).includes(CardName.EBONY_PROJECT);
      expect(withoutColonies).does.not.include(CardName.FIRST_COLONY);
      const withColonies = preludes(testGame(2, {frenchOpenExpansion: true, preludeExtension: true, coloniesExtension: true})[0]);
      expect(withColonies).includes(CardName.FIRST_COLONY);
      // Without Prelude, nobody is dealt preludes, so none of these appear.
      const [game] = testGame(2, {frenchOpenExpansion: true});
      expect(game.players.flatMap((p) => p.dealtPreludeCards)).has.length(0);
    });

    it('corporations join the corporation deck', () => {
      const [game] = testGame(2, {frenchOpenExpansion: true});
      const corps = new GameCards(game.gameOptions).getCorporationCards().map((c) => c.name);
      expect(corps).includes(CardName.DESERTRON);
      expect(corps).includes(CardName.WORLD_SERIES_OF_MARS);
    });
  });

  describe('project cards', () => {
    it('Burners', () => {
      const [/* game */, player] = testGame(2);
      const card = new Burners();
      player.playCard(card);
      expect(player.production.heat).eq(2);
      expect(card.canAct(player)).is.false;
      player.plants = 1;
      expect(card.canAct(player)).is.true;
      card.action(player);
      runAllActions(player.game);
      expect(player.plants).eq(0);
      expect(player.heat).eq(4);
    });

    it('Project Incubator draws a card sharing a tag', () => {
      const [game, player] = testGame(2);
      const card = new ProjectIncubator();
      player.playCard(card);
      runAllActions(game);
      expect(player.terraformRating).eq(21);
      expect(card.canAct(player)).is.false;
      const discarded = new Research();
      player.cardsInHand.push(discarded);
      expect(card.canAct(player)).is.true;
      const select = cast(card.action(player), SelectCard);
      select.cb([discarded]);
      runAllActions(game);
      expect(player.cardsInHand).has.length(1);
      const drawn = player.cardsInHand[0];
      expect(drawn.tags.some((t) => t === Tag.SCIENCE)).is.true;
    });

    it('Landscaper: 2 plants whenever any city is placed', () => {
      const [game, player, opponent] = testGame(2);
      const card = new Landscaper();
      expect(card.canPlay(player)).is.false;
      addCity(opponent);
      addCity(player);
      expect(card.canPlay(player)).is.true;
      player.playedCards.push(card);
      addCity(opponent);
      runAllActions(game);
      expect(player.plants).eq(2);
    });

    it('Planning Restriction: +5 M€ for keeping no cards, -5 M€ for keeping more than one', () => {
      const [game, player] = testGame(2);
      player.playedCards.push(new PlanningRestriction());
      const cards = game.projectDeck.drawN(game, 4);

      player.megaCredits = 20;
      let select = cast(new ChooseCards(player, cards, {paying: true, researchPhase: true}).execute(), SelectCard);
      select.cb([]);
      runAllActions(game);
      expect(player.megaCredits).eq(25);

      player.megaCredits = 20;
      select = cast(new ChooseCards(player, cards, {paying: true, researchPhase: true}).execute(), SelectCard);
      select.cb([cards[0]]);
      runAllActions(game);
      expect(player.megaCredits).eq(17);

      player.megaCredits = 20;
      select = cast(new ChooseCards(player, cards, {paying: true, researchPhase: true}).execute(), SelectCard);
      select.cb([cards[1], cards[2]]);
      runAllActions(game);
      expect(player.megaCredits).eq(20 - 6 - 5);

      // With 10 M€ you can't keep 2 any more (6 + 5 = 11).
      player.megaCredits = 10;
      select = cast(new ChooseCards(player, cards, {paying: true, researchPhase: true}).execute(), SelectCard);
      expect(select.config.max).eq(1);
    });

    it('Baths of Olympus: city next to an ocean, and 6 heat raises the temperature', () => {
      const [game, player] = testGame(2);
      const card = new BathsOfOlympus();
      player.production.override({energy: 1});
      expect(card.canPlay(player)).is.false;
      const ocean = addOcean(player);
      addOcean(player);
      expect(card.canPlay(player)).is.true;
      player.playCard(card);
      runAllActions(game);
      const select = cast(player.popWaitingFor(), SelectSpace);
      expect(select.spaces.every((s) => game.board.getAdjacentSpaces(s).some((a) => a.tile?.tileType === TileType.OCEAN))).is.true;
      expect(select.spaces.some((s) => game.board.getAdjacentSpaces(s).includes(ocean))).is.true;
      select.cb(select.spaces[0]);
      expect(game.board.getCities(player)).has.length(1);
      expect(player.production.heat).eq(3);
      expect(player.production.energy).eq(0);

      const convert = new ConvertHeat();
      player.heat = 6;
      expect(convert.canAct(player)).is.true;
      const temperature = game.getTemperature();
      churn(convert.action(player), player);
      expect(player.heat).eq(0);
      expect(game.getTemperature()).eq(temperature + 2);
    });

    it('Hydraulic City: a city on an ocean, 2 TR, 1 card per 2 oceans', () => {
      const [game, player] = testGame(2);
      const card = new HydraulicCity();
      player.production.override({energy: 1});
      maxOutOceans(player, 5);
      expect(card.canPlay(player)).is.true;
      const tr = player.terraformRating;
      const hand = player.cardsInHand.length;
      player.playCard(card);
      runAllActions(game);
      const select = cast(player.popWaitingFor(), SelectSpace);
      select.cb(select.spaces[0]);
      runAllActions(game);
      expect(select.spaces[0].tile?.tileType).eq(TileType.OCEAN_CITY);
      expect(game.board.getOceanSpaces()).has.length(5);
      expect(player.terraformRating).eq(tr + 2);
      expect(player.cardsInHand).has.length(hand + 2);
      expect(player.production.energy).eq(0);
    });

    it('Massive Evaporation', () => {
      const [game, player] = testGame(2);
      const card = new MassiveEvaporation();
      maxOutOceans(player, 7);
      expect(card.canPlay(player)).is.false;
      maxOutOceans(player, 8);
      expect(card.canPlay(player)).is.true;
      const tr = player.terraformRating;
      player.playCard(card);
      runAllActions(game);
      expect(game.getTemperature()).eq(-26);
      expect(player.terraformRating).eq(tr + 3);
    });

    it('Optimized Irrigation counts greeneries next to oceans', () => {
      const [game, player, opponent] = testGame(2);
      const card = new OptimizedIrrigation();
      setTemperature(game, -12);
      expect(card.canPlay(player)).is.false;
      setTemperature(game, -10);
      expect(card.canPlay(player)).is.true;
      const ocean = addOcean(player);
      const next = game.board.getAdjacentSpaces(ocean).filter((s) => s.spaceType === SpaceType.LAND && s.tile === undefined);
      addGreenery(opponent, next[0].id);
      addGreenery(player, next[1].id);
      expect(OptimizedIrrigation.count(player)).eq(2);
      card.play(player);
      expect(player.production.megacredits).eq(2);
    });

    it('Heat Network: 2 heat production, 6 with 3 power tags', () => {
      const [/* game */, player] = testGame(2);
      new HeatNetwork().play(player);
      expect(player.production.heat).eq(2);
      player.playedCards.push(fakeCard({tags: [Tag.POWER, Tag.POWER]}));
      player.playedCards.push(new HeatNetwork());
      player.production.override({heat: 0});
      new HeatNetwork().play(player);
      expect(player.production.heat).eq(6);
    });

    it('Shareholders\' Meeting', () => {
      const [/* game */, player, opponent] = testGame(2);
      player.cardsInHand.push(fakeCard(), fakeCard());
      opponent.cardsInHand.push(fakeCard(), fakeCard(), fakeCard());
      new ShareholdersMeeting().play(player);
      expect(player.megaCredits).eq(5);
    });

    it('Public Contract Distribution: you pick first, then each other player', () => {
      const [game, player, opponent] = testGame(2);
      const card = new PublicContractDistribution();
      const tr = player.terraformRating;
      player.playCard(card);
      runAllActions(game);
      const mine = cast(player.popWaitingFor(), SelectCard);
      expect(mine.cards).has.length(5);
      mine.cb([mine.cards[0]]);
      runAllActions(game);
      const theirs = cast(opponent.popWaitingFor(), SelectCard);
      expect(theirs.cards).has.length(4);
      theirs.cb([theirs.cards[0]]);
      runAllActions(game);
      expect(player.cardsInHand).has.length(1);
      expect(opponent.cardsInHand).has.length(1);
      expect(player.terraformRating).eq(tr + 1);
    });

    it('Joule Effect', () => {
      const [/* game */, player] = testGame(2);
      player.production.override({energy: 3, heat: 2});
      new JouleEffect().play(player);
      expect(player.heat).eq(5);
    });

    it('Investment in Research: cards cost 2 M€ less this generation', () => {
      const [game, player] = testGame(2);
      const card = new InvestmentInResearch();
      player.playCard(card);
      expect(player.getCardCost(new Research())).eq(9);
      game.generation++;
      expect(player.getCardCost(new Research())).eq(11);
    });

    it('Shooting Star Rain: raise a parameter of your choice and gain 2 standard resources', () => {
      const [game, player] = testGame(2);
      const card = new ShootingStarRain();
      player.playCard(card);
      runAllActions(game);
      const [first, second] = [player.popWaitingFor(), (runAllActions(game), player.popWaitingFor())];
      const inputs = [first, second];
      const options = cast(inputs.find((i) => i instanceof OrOptions), OrOptions);
      expect(inputs.some((i) => i instanceof SelectResources)).is.true;
      expect(options.options).has.length(3);
      options.options[1].cb();
      expect(game.getOxygenLevel()).eq(1);
    });

    it('Retroforming lowers temperature and oxygen and removes an ocean, without TR loss', () => {
      const [game, player] = testGame(2);
      setTemperature(game, -20);
      game.increaseOxygenLevel(player, 2);
      addOcean(player);
      const tr = player.terraformRating;
      player.playCard(new Retroforming());
      runAllActions(game);
      const select = cast(player.popWaitingFor(), SelectSpace);
      select.cb(select.spaces[0]);
      expect(game.getTemperature()).eq(-22);
      expect(game.getOxygenLevel()).eq(1);
      expect(game.board.getOceanSpaces()).has.length(0);
      expect(player.terraformRating).eq(tr);
    });

    it('Residence Tax: 3 M€ per city for every player, and you lose 1 TR', () => {
      const [game, player, opponent] = testGame(2);
      addCity(player);
      addCity(opponent);
      addCity(opponent);
      player.megaCredits = 10;
      opponent.megaCredits = 4;
      const tr = player.terraformRating;
      player.playCard(new ResidenceTax());
      runAllActions(game);
      expect(player.megaCredits).eq(7);
      expect(opponent.megaCredits).eq(0);
      expect(player.terraformRating).eq(tr - 1);
    });
  });

  describe('preludes', () => {
    it('Compromise', () => {
      const [/* game */, player] = testGame(2);
      player.playCard(new Compromise());
      runAllActions(player.game);
      expect(player.terraformRating).eq(18);
      expect(player.production.megacredits).eq(8);
    });

    it('Industrial Generators', () => {
      const [game, player] = testGame(2);
      player.playCard(new IndustrialGenerators());
      runAllActions(game);
      expect(player.production.energy).eq(2);
      expect(player.cardsInHand.filter((c) => c.tags.includes(Tag.BUILDING))).has.length(2);
    });

    it('Ebony Project: a standard resource per greenery, this one too', () => {
      const [game, player] = testGame(2);
      player.playCard(new EbonyProject());
      runAllActions(game);
      const space = cast(player.popWaitingFor(), SelectSpace);
      space.cb(space.spaces[0]);
      runAllActions(game);
      const resource = cast(player.popWaitingFor(), SelectResource);
      resource.cb('energy');
      expect(player.energy).eq(1);
      addGreenery(player);
      runAllActions(game);
      cast(player.popWaitingFor(), SelectResource).cb('energy');
      expect(player.energy).eq(2);
    });

    it('Commercial Prospecting: spend X M€, draw X, keep 3', () => {
      const [game, player] = testGame(2);
      player.megaCredits = 10;
      player.playCard(new CommercialProspecting());
      runAllActions(game);
      expect(player.production.megacredits).eq(1);
      const options = cast(player.popWaitingFor(), OrOptions);
      cast(options.options[0], SelectAmount).cb(5);
      runAllActions(game);
      const keep = cast(player.popWaitingFor(), SelectCard);
      expect(keep.cards).has.length(5);
      keep.cb(keep.cards.slice(0, 3));
      expect(player.megaCredits).eq(5);
      expect(player.cardsInHand).has.length(3);
    });

    it('Second Chance', () => {
      const [game, player] = testGame(2);
      player.cardsInHand.push(new Research(), new Burners(), new Landscaper());
      player.playCard(new SecondChance());
      runAllActions(game);
      const select = cast(player.popWaitingFor(), SelectCard);
      select.cb([player.cardsInHand[0], player.cardsInHand[1]]);
      runAllActions(game);
      expect(player.cardsInHand).has.length(3);
      expect(player.cardsInHand.map((c) => c.name)).does.not.include(CardName.RESEARCH);
      expect(player.production.megacredits).eq(3);
    });

    it('Industrial Espionage plays a prelude another player discarded', () => {
      const [game, player, opponent] = testGame(2, {preludeExtension: true});
      const discarded = newPrelude(CardName.DONATION)!;
      opponent.dealtPreludeCards = [discarded];
      game.preludeDeck.discard(discarded);
      expect(IndustrialEspionage.candidates(player).map((c) => c.name)).deep.eq([CardName.DONATION]);
      const mc = player.megaCredits;
      player.playCard(new IndustrialEspionage());
      runAllActions(game);
      const options = cast(player.popWaitingFor(), OrOptions);
      cast(options.options[0], SelectCard).cb([discarded]);
      runAllActions(game);
      expect(player.megaCredits).eq(mc + 21);
      expect(game.preludeDeck.discardPile.map((c) => c.name)).does.not.include(CardName.DONATION);
    });
  });

  describe('corporations', () => {
    it('Desertron: first action draws a tile card; moving a city collects the new space\'s bonus', () => {
      const [game, player] = testGame(2);
      const corp = new Desertron();
      player.playCorporationCard(corp);
      expect(player.production.energy).eq(1);
      corp.initialAction(player);
      runAllActions(game);
      expect(player.cardsInHand).has.length(1);
      expect(FrenchOpen.placesNonOceanTile(player.cardsInHand[0])).is.true;

      expect(corp.canAct(player)).is.false;
      const city = addCity(player);
      expect(corp.canAct(player)).is.true;
      const select = cast(corp.action(player), SelectSpace);
      const to = cast(select.cb(city), SelectSpace);
      expect(to.spaces.length).greaterThan(0);
      expect(to.spaces.every((s) => game.board.getAdjacentSpaces(city).includes(s))).is.true;
      const target = to.spaces[0];
      to.cb(target);
      expect(city.tile).is.undefined;
      expect(target.tile?.tileType).eq(TileType.CITY);
      expect(target.player).eq(player);
    });

    it('GreenPower: science and plant cards cost 1 less; 3 M€ per greenery', () => {
      const [game, player] = testGame(2);
      player.playCorporationCard(new GreenPower());
      expect(player.getCardCost(new Research())).eq(10);
      expect(player.getCardCost(new Burners())).eq(13);
      expect(player.getCardCost(new HeatNetwork())).eq(10);
      const mc = player.megaCredits;
      addGreenery(player);
      runAllActions(game);
      expect(player.megaCredits).eq(mc + 3);
    });

    it('Thieves\' Guild doubles the effect of the card it holds', () => {
      const [game, player, opponent] = testGame(2);
      const guild = new ThievesGuild();
      player.playCorporationCard(guild);
      const rover = new RoverConstruction();
      const catapult = new EarthCatapult();
      player.playedCards.push(rover, catapult);
      expect(guild.canAct(player)).is.true;
      const select = cast(guild.action(player), SelectCard);
      expect(select.cards.map((c) => c.name)).has.members([CardName.ROVER_CONSTRUCTION, CardName.EARTH_CATAPULT]);
      select.cb([rover]);
      const mc = player.megaCredits;
      addCity(opponent);
      runAllActions(game);
      expect(player.megaCredits).eq(mc + 4);
      // Catapult's discount isn't doubled yet; move it onto the guild.
      expect(player.getCardCost(new Research())).eq(9);
      cast(guild.action(player), SelectCard).cb([catapult]);
      expect(player.getCardCost(new Research())).eq(7);
      // Serialization keeps the held card.
      const copy = new ThievesGuild();
      const serialized = {name: guild.name} as never;
      guild.serialize(serialized);
      copy.deserialize(serialized);
      expect(copy.data.held).eq(CardName.EARTH_CATAPULT);
    });

    it('Workers\' Guild: steel pays for any card through its action', () => {
      const [/* game */, player] = testGame(2);
      const guild = new WorkersGuild();
      player.playCorporationCard(guild);
      expect(player.steel).eq(10);
      expect(player.production.steel).eq(2);
      player.megaCredits = 0;
      const research = new Research();
      player.cardsInHand.push(research);
      expect(player.canPlay(research)).is.false;
      expect(guild.canAct(player)).is.true;
      const select = cast(guild.action(player), SelectProjectCardToPlay);
      expect(select.cards.map((c) => c.name)).deep.eq([CardName.RESEARCH]);
      select.payAndPlay(research, Payment.of({steel: 6}));
      expect(player.playedCards.has(CardName.RESEARCH)).is.true;
      expect(player.steel).eq(4);
      expect(guild.data.pending).is.false;
      expect(FrenchOpen.canUseSteel(player, research)).is.false;
    });

    it('Ludophiles copies a corporation an opponent discarded, without its start', () => {
      const [game, player, opponent] = testGame(2);
      const corp = new Ludophiles();
      player.playCorporationCard(corp);
      opponent.dealtCorporationCards = [new Helion(), new PointLuna()];
      opponent.playCorporationCard(opponent.dealtCorporationCards[0]);
      const mc = player.megaCredits;
      const select = cast(corp.initialAction(player), SelectCard);
      expect(select.cards.map((c) => c.name)).deep.eq([CardName.POINT_LUNA]);
      select.cb([select.cards[0]]);
      expect(player.playedCards.has(CardName.POINT_LUNA)).is.true;
      expect(player.megaCredits).eq(mc);
      expect(player.production.titanium).eq(0);
      // Point Luna's effect works: an Earth tag draws a card.
      player.playCard(fakeCard({tags: [Tag.EARTH]}));
      runAllActions(game);
      expect(player.cardsInHand).has.length(1);
    });

    it('Green Sun reacts to every step any player raises', () => {
      const [game, player, opponent] = testGame(2);
      const corp = new GreenSun();
      player.playCorporationCard(corp);
      expect(player.production.steel).eq(1);
      expect(player.production.plants).eq(1);
      game.increaseTemperature(opponent, 1);
      runAllActions(game);
      expect(corp.resourceCount).eq(1);
      game.increaseOxygenLevel(opponent, 1);
      runAllActions(game);
      const options = cast(player.popWaitingFor(), OrOptions);
      options.options[2].cb();
      expect(corp.resourceCount).eq(0);
      expect(player.steel).eq(1);
    });

    it('World Series of Mars: deal the opening cards and earn M€ for matching tags', () => {
      const [game, player, opponent, third] = testGame(3);
      const corp = new WorldSeriesOfMars();
      player.playCorporationCard(corp);
      const keep = cast(corp.initialAction(player), SelectCard);
      expect(keep.cards).has.length(3);
      const give = cast(keep.cb([keep.cards[0]]), SelectCard);
      expect(give.cards).has.length(2);
      give.cb([give.cards[0]]);
      expect(player.cardsInHand).has.length(1);
      expect(opponent.cardsInHand).has.length(1);
      expect(third.cardsInHand).has.length(1);

      player.playedCards.push(fakeCard({name: 'a' as CardName, tags: [Tag.SCIENCE, Tag.SCIENCE]}));
      const mc = player.megaCredits;
      player.playCard(fakeCard({name: 'b' as CardName, tags: [Tag.SCIENCE]}));
      runAllActions(game);
      expect(player.megaCredits).eq(mc + 2);
      const mc2 = player.megaCredits;
      player.playCard(fakeCard({name: 'c' as CardName, tags: [Tag.SCIENCE, Tag.SCIENCE]}));
      runAllActions(game);
      expect(player.megaCredits).eq(mc2 + 3);
    });
  });
});
