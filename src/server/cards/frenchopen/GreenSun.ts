import {CorporationCard} from '../corporation/CorporationCard';
import {ICorporationCard} from '../corporation/ICorporationCard';
import {CardName} from '../../../common/cards/CardName';
import {Tag} from '../../../common/cards/Tag';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {CardResource} from '../../../common/CardResource';
import {IPlayer} from '../../IPlayer';
import {OrOptions} from '../../inputs/OrOptions';
import {SelectOption} from '../../inputs/SelectOption';
import {Resource} from '../../../common/Resource';
import {SimpleDeferredAction} from '../../deferredActions/DeferredAction';
import {Priority} from '../../deferredActions/Priority';
import {all} from '../Options';

export class GreenSun extends CorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.GREEN_SUN,
      tags: [Tag.PLANT],
      startingMegaCredits: 43,
      resourceType: CardResource.SCIENCE,
      behavior: {
        production: {steel: 1, plants: 1},
      },

      metadata: {
        cardNumber: 'FOC6',
        description: 'You start with 43 M€, 1 steel production and 1 plant production.',
        renderData: CardRenderer.builder((b) => {
          b.br.br;
          b.megacredits(43).production((pb) => pb.steel(1).plants(1));
          b.corpBox('effect', (ce) => {
            ce.vSpace(Size.MEDIUM);
            ce.effect('When any player raises a global parameter, add 1 science resource here, or remove 1 from here to gain 1 plant or 1 steel.', (eb) => {
              eb.temperature(1, {all}).asterix().startEffect
                .resource(CardResource.SCIENCE).or().plants(1).slash().steel(1).asterix();
            });
          });
        }),
      },
    });
  }

  /** Called once per step of any global parameter that any player raises. */
  public onStep(owner: IPlayer, raiser: IPlayer) {
    owner.game.defer(new SimpleDeferredAction(owner, () => {
      if (this.resourceCount === 0) {
        owner.addResourceTo(this, {qty: 1, log: true});
        return undefined;
      }
      return new OrOptions(
        new SelectOption('Add 1 science resource to Green Sun').andThen(() => {
          owner.addResourceTo(this, {qty: 1, log: true});
          return undefined;
        }),
        new SelectOption('Remove 1 science resource from Green Sun to gain 1 plant').andThen(() => {
          owner.removeResourceFrom(this, 1, {log: false});
          owner.stock.add(Resource.PLANTS, 1, {log: true, from: {card: this}});
          return undefined;
        }),
        new SelectOption('Remove 1 science resource from Green Sun to gain 1 steel').andThen(() => {
          owner.removeResourceFrom(this, 1, {log: false});
          owner.stock.add(Resource.STEEL, 1, {log: true, from: {card: this}});
          return undefined;
        }),
      ).setTitle('Green Sun: a global parameter was raised');
    }), owner === raiser ? Priority.DEFAULT : Priority.OPPONENT_TRIGGER);
  }
}
