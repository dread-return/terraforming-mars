import {expect} from 'chai';
import {testGame} from '../TestGame';
import {generationsLeft, playerValue} from '../../src/server/bots/StateValue';
import {BoardName} from '../../src/common/boards/BoardName';
import {Phase} from '../../src/common/Phase';
import {Orbit} from '../../src/server/boards/Orbit';
import {setOxygenLevel, setTemperature} from '../TestingUtils';
import {cast} from '../../src/common/utils/utils';
import {SelectOption} from '../../src/server/inputs/SelectOption';
import {TileType} from '../../src/common/TileType';
import {REDS_POLICY_3} from '../../src/server/turmoil/parties/Reds';

// The Legacy of Mars boards, as the bots see them.
describe('Bots on the Legacy of Mars boards', () => {
  it('count radiation protection towards the end of the game', () => {
    const [game] = testGame(2, {boardName: BoardName.LEGACY_MEDEA});
    setOxygenLevel(game, 23);
    setTemperature(game, 8);
    const withRadiationOpen = generationsLeft(game);
    expect(withRadiationOpen).gt(1);
    game.radiation = 36;
    expect(generationsLeft(game)).lt(withRadiationOpen);
  });

  it('value moving the ship along the orbit track', () => {
    const [game, player] = testGame(2, {boardName: BoardName.LEGACY_PROXIMA});
    const before = playerValue(game, player);
    Orbit.advance(player);
    expect(playerValue(game, player) - before).gt(1);
  });

  it('value heat on Proxima, where Twilight farming turns it into plants', () => {
    const [game, player] = testGame(2, {boardName: BoardName.LEGACY_PROXIMA});
    const before = playerValue(game, player);
    player.heat = 4;
    expect(playerValue(game, player) - before).gt(1);
  });

  it('value a reserved space by its bonus', () => {
    const [game, player] = testGame(2, {boardName: BoardName.LEGACY_PROXIMA});
    const space = game.board.getSpaceOrThrow('03');
    const before = playerValue(game, player);
    space.player = player;
    expect(playerValue(game, player) - before).gt(0);
  });
});

describe('World Government Terraforming on the radiation boards', () => {
  it('can raise radiation protection, with no TR', () => {
    const [game, player] = testGame(2, {boardName: BoardName.LEGACY_PROXIMA, solarPhaseOption: true});
    setOxygenLevel(game, 14);
    for (const space of game.board.getAvailableSpacesForOcean(player).slice(0, 11)) {
      game.simpleAddTile(player, space, {tileType: TileType.OCEAN});
    }
    game.phase = Phase.SOLAR;
    const input = game.worldGovernmentTerraformingInput(player);
    expect(input.options.map((o) => String(o.title))).deep.eq(['Increase radiation protection']);
    const tr = player.terraformRating;
    cast(input.options[0], SelectOption).cb(undefined);
    expect(game.radiation).eq(2);
    expect(player.terraformRating).eq(tr);
  });

  it('is skipped when nothing it can raise is left', () => {
    const [game, player] = testGame(2, {boardName: BoardName.LEGACY_MEDEA, solarPhaseOption: true});
    setOxygenLevel(game, 23);
    setTemperature(game, 8);
    game.radiation = 36;
    expect(game.worldGovernmentTerraformingInput(player).options).is.empty;
  });
});

describe('Reds policy action on boards without an ocean track', () => {
  it('is not offered when the only thing below its maximum is oceans that can\'t be removed', () => {
    const [game, player] = testGame(2, {expansions: {turmoil: true}, boardName: BoardName.LEGACY_MEDEA});
    setOxygenLevel(game, 23);
    setTemperature(game, 8);
    player.megaCredits = 10;
    // Medea starts with glaciers on the board, but has no ocean track to lower.
    expect(game.board.getOceanSpaces().length).gt(0);
    expect(REDS_POLICY_3.canAct(player)).is.false;
    setTemperature(game, 6);
    expect(REDS_POLICY_3.canAct(player)).is.true;
  });
});
