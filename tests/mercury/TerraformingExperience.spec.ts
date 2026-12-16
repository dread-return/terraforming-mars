import {expect} from 'chai';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '../../src/server/IGame';
import {addCity, addGreenery, addOcean, runAllActions} from '../TestingUtils';
import {cast} from '../../src/common/utils/utils';
import {CardName} from '../../src/common/cards/CardName';
import {Mercury} from '../../src/server/mercury/Mercury';
import {isActCard} from '../../src/server/mercury/ActCard';
import {newProjectCard} from '../../src/server/createCard';
import {OrOptions} from '../../src/server/inputs/OrOptions';
import {TerraformingExperience} from '../../src/server/cards/mercury/TerraformingExperience';
import {BoardType} from '../../src/server/boards/BoardType';

describe('TerraformingExperience', () => {
  let card: TerraformingExperience;
  let game: IGame;
  let player: TestPlayer;
  let player2: TestPlayer;

  beforeEach(() => {
    card = new TerraformingExperience();
    [game, player, player2] = testGame(2, {expansions: {mercury: true}});
    player.playedCards.push(card);
  });

  it('draws a project card and an Act card', () => {
    const hand = player.cardsInHand.length;
    const acts = player.actCardsInHand.length;
    player.playedCards.remove(card);
    player.playCard(card);
    runAllActions(game);
    expect(player.cardsInHand).to.have.length(hand + 1);
    expect(player.actCardsInHand).to.have.length(acts + 1);
  });

  it('the first greenery or ocean adds 1 data, with no question', () => {
    addGreenery(player);
    runAllActions(game);
    expect(player.popWaitingFor()).is.undefined;
    expect(card.resourceCount).eq(1);
  });

  it('with data on it, an ocean may turn 1 data into 1 asset on an Act', () => {
    const act = newProjectCard(CardName.ZERO_GRAVITY_RACING)!;
    if (!isActCard(act)) {
      throw new Error('not an Act');
    }
    player.actCardsInHand.push(act);
    const dev = Mercury.startDevelopment(act, player, player2)!;
    card.resourceCount = 1;

    addOcean(player);
    runAllActions(game);
    const options = cast(player.popWaitingFor(), OrOptions);
    options.options[1].cb();
    runAllActions(game);
    expect(card.resourceCount).eq(0);
    expect(dev.progress[0]).eq(1);
  });

  it('with data on it, may add more data instead', () => {
    card.resourceCount = 1;
    addOcean(player);
    runAllActions(game);
    cast(player.popWaitingFor(), OrOptions).options[0].cb();
    runAllActions(game);
    expect(card.resourceCount).eq(2);
  });

  it('ignores cities, other players\' tiles, and tiles off Mars', () => {
    addCity(player);
    addGreenery(player2);
    runAllActions(game);
    expect(card.resourceCount).eq(0);

    const space = addOcean(player2);
    card.onTilePlaced(player, player, space, BoardType.MOON);
    runAllActions(game);
    expect(card.resourceCount).eq(0);
  });
});
