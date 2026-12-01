import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {Board} from '../../boards/Board';
import {Space} from '../../boards/Space';
import {PlaceCityTile} from '../../deferredActions/PlaceCityTile';
import {CanAffordOptions} from '../../IPlayer';

export class BathsOfOlympus extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.BATHS_OF_OLYMPUS,
      tags: [Tag.CITY, Tag.BUILDING],
      cost: 17,
      requirements: {oceans: 2},

      behavior: {
        production: {energy: -1, heat: 3},
      },

      metadata: {
        cardNumber: 'FO05',
        renderData: CardRenderer.builder((b) => {
          b.effect('Raising the temperature with heat costs you 6 heat instead of 8.', (eb) => {
            eb.heat(6).startEffect.temperature(1);
          }).br;
          b.production((pb) => pb.minus().energy(1).br.plus().heat(3)).nbsp.city().asterix();
        }),
        description: 'Requires 2 ocean tiles. Place a city tile next to at least one ocean tile. Decrease your energy production 1 step and increase your heat production 3 steps.',
      },
    });
  }

  public static spaces(player: IPlayer, canAffordOptions?: CanAffordOptions): ReadonlyArray<Space> {
    const board = player.game.board;
    return board.getAvailableSpacesForCity(player, canAffordOptions)
      .filter((space) => board.getAdjacentSpaces(space).some(Board.isOceanSpace));
  }

  public override bespokeCanPlay(player: IPlayer, canAffordOptions: CanAffordOptions) {
    return BathsOfOlympus.spaces(player, canAffordOptions).length > 0;
  }

  public override bespokePlay(player: IPlayer) {
    player.game.defer(new PlaceCityTile(player, {
      spaces: BathsOfOlympus.spaces(player),
      title: 'Select space next to an ocean for city tile',
    }));
    return undefined;
  }
}
