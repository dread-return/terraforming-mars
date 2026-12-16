import {IParty} from '../parties/IParty';
import {Party} from '../parties/Party';
import {PartyName} from '../../../common/turmoil/PartyName';
import {Resource} from '../../../common/Resource';
import {Tag} from '../../../common/cards/Tag';
import {IPolicy} from '../Policy';
import {IPlayer} from '../../IPlayer';
import {Industries} from '../../industries/Industries';
import {buyFirstCardPolicy, cardsWithoutTags, MegacreditBonus, tagChoice} from './GigaHelpers';

const from = {partyName: PartyName.EMPOWER};

const BONUS_A = new MegacreditBonus('Eb01', PartyName.EMPOWER,
  'Gain 1 M€ for every energy tag, nuclear tag and card with no tag you have',
  (player) => player.tags.count(Tag.POWER, 'raw') + player.tags.count(Tag.RADIOACTIVE, 'raw') + cardsWithoutTags(player));

const BONUS_B = new MegacreditBonus('Eb02', PartyName.EMPOWER,
  'Gain 1 M€ for every energy production you have and 2 M€ for every industry you own',
  (player) => player.production.energy + 2 * Industries.owned(player));

// Both ways (Leo, 2026-12-16): energy pays for things as 2 M€, and whenever a card, action or trade costs energy, the
// player may pay 2 M€ for any of it instead (Player.availableEnergy / Player.payEnergy). Effects that turn any amount of
// energy into something else (Power Infrastructure...) still take energy only: with M€ they would be plain conversions.
const POLICY_1: IPolicy = {
  id: 'Ep01',
  description: 'Energy resources can be used as 2 M€ each, and 2 M€ can be paid in place of each energy you spend',
  energyValue: 2,
  megacreditsPerEnergy: 2,
};

const POLICY_2: IPolicy = {
  id: 'Ep02',
  description: 'Gain 2 energy every time you raise or lower your energy production',
  onProductionChanged(player: IPlayer, resource: Resource) {
    if (resource === Resource.ENERGY) {
      player.stock.add(Resource.ENERGY, 2, {log: true, from});
    }
  },
};

const POLICY_3: IPolicy = {
  id: 'Ep03',
  description: 'You are considered to have 2 more energy tags',
  tagBonus: (_player: IPlayer, tag: Tag) => tag === Tag.POWER ? 2 : 0,
};

const POLICY_4 = buyFirstCardPolicy('Ep04', PartyName.EMPOWER,
  'Action: choose the energy tag or the nuclear tag, and spend 4 M€ to buy the first card with that tag',
  [tagChoice(Tag.POWER), tagChoice(Tag.RADIOACTIVE)]);

export class GigaEmpower extends Party implements IParty {
  readonly name = PartyName.EMPOWER;
  readonly bonuses = [BONUS_A, BONUS_B];
  readonly policies = [POLICY_1, POLICY_2, POLICY_3, POLICY_4];
}
