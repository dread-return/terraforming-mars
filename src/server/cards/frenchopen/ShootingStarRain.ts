import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {OrOptions} from '../../inputs/OrOptions';
import {SelectOption} from '../../inputs/SelectOption';
import {PlaceOceanTile} from '../../deferredActions/PlaceOceanTile';

export class ShootingStarRain extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.EVENT,
      name: CardName.SHOOTING_STAR_RAIN,
      tags: [Tag.SPACE],
      cost: 12,

      behavior: {
        standardResource: {count: 2, same: false},
      },

      metadata: {
        cardNumber: 'FO14',
        renderData: CardRenderer.builder((b) => {
          b.temperature(1).slash().oxygen(1).slash().oceans(1).slash().venus(1).asterix().br;
          b.wild(2).asterix();
        }),
        description: 'Raise a global parameter of your choice 1 step. Gain 2 standard resources (any mix).',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    const game = player.game;
    const options = new OrOptions();
    options.title = 'Shooting Star Rain: raise a global parameter';
    if (game.getTemperature() < game.max.temperature) {
      options.options.push(new SelectOption('Raise the temperature').andThen(() => {
        game.increaseTemperature(player, 1);
        return undefined;
      }));
    }
    if (game.getOxygenLevel() < game.max.oxygen) {
      options.options.push(new SelectOption('Raise the oxygen').andThen(() => {
        game.increaseOxygenLevel(player, 1);
        return undefined;
      }));
    }
    if (game.canAddOcean()) {
      options.options.push(new SelectOption('Place an ocean tile').andThen(() => {
        game.defer(new PlaceOceanTile(player));
        return undefined;
      }));
    }
    if (game.gameOptions.venusNextExtension && game.getVenusScaleLevel() < game.max.venus) {
      options.options.push(new SelectOption('Raise Venus').andThen(() => {
        game.increaseVenusScaleLevel(player, 1);
        return undefined;
      }));
    }
    if (options.options.length === 0) {
      return undefined;
    }
    return options.options.length === 1 ? options.options[0] : options;
  }
}
