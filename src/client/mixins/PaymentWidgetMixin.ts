// Common code for SelectPayment and SelectProjectCardToPlay
import {defineComponent} from 'vue';
import {CardName} from '@/common/cards/CardName';
import {CardModel} from '@/common/models/CardModel';
import {SelectPaymentModel, SelectProjectCardToPlayModel} from '@/common/models/PlayerInputModel';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {Units} from '@/common/Units';
import {CardResource} from '@/common/CardResource';
import {getCard} from '@/client/cards/ClientCardManifest';
import {DEFAULT_PAYMENT_VALUES, Payment} from '@/common/inputs/Payment';
import {SpendableResource} from '@/common/inputs/Spendable';
import {Ledger, newDefaultLedger} from '../components/PaymentLedger';
import {ALL_RESOURCES} from '@/common/Resource';

export type DataModel = {
  cost: number,
  payment: Payment,
  card: CardModel | undefined,
  available: Units | undefined,
};

export const PaymentWidgetMixin = defineComponent({
  // Props are intentionally re-declared by consumers (SelectPayment, SelectProjectCardToPlay)
  // to narrow playerinput's type. Component declarations override mixin declarations in Vue's
  // merge, so this broad union is only used within the mixin's own methods.
  props: {
    playerView: {
      type: Object as () => PlayerViewModel,
      required: true,
    },
    playerinput: {
      type: Object as () => SelectPaymentModel | SelectProjectCardToPlayModel,
      required: true,
    },
  },
  data(): DataModel {
    return {
      // payment and cost are shared by both consumers.
      cost: 0,
      payment: {...Payment.EMPTY},
      // card and available are undefined here; SelectProjectCardToPlay overrides both in its
      // own data(). SelectPayment never sets them — getAvailableUnits takes the fallback
      // path when available is undefined, and card is only accessed with optional chaining.
      card: undefined,
      available: undefined,
    };
  },
  methods: {
    buildLedger(
      order: ReadonlyArray<SpendableResource>,
      reserveUnits: Units,
    ): Ledger {
      const ledger = newDefaultLedger();

      function isStandardResource(x: unknown): x is keyof Units {
        return typeof x === 'string' && (ALL_RESOURCES as ReadonlyArray<string>).includes(x);
      }

      const available = this.getAvailableUnits();
      for (const unit of order) {
        const rate = this.getResourceRate(unit);
        ledger[unit] = {
          available: available[unit],
          rate: rate,
          reserved: isStandardResource(unit) ? reserveUnits[unit] > 0 : false,
          nonGreedy: !this.isGreedy(unit, rate),
        };
        // Epic Corporations: show the corporation's own resource (robots, alloy, science...).
        const epicType = this.playerinput.epicResourceType;
        if (unit === 'epicResources' && epicType !== undefined) {
          ledger[unit].icon = 'resource-icon--epic-' + epicType.toLowerCase().replace(/ /g, '-');
          ledger[unit].label = epicType;
        }
      }
      return ledger;
    },

    /** True when `unit` pays for anything, like M€ (Epic Corporations: Le Martian, Arboralists, ARC, ELM, TRON). */
    isMoney(unit: SpendableResource): boolean {
      return this.playerinput.moneyResources?.[unit] !== undefined;
    },

    isGreedy(unit: SpendableResource, rate: number): boolean {
      // Nothing is gained by using these before M€, unless they are worth more than usual here.
      if (rate <= (this.playerinput.moneyResources?.[unit]?.value ?? 0)) {
        return false;
      }
      if (unit === 'heat' || unit === 'energy') {
        return false;
      }

      if (unit === 'titanium') {
        // Luna Trade Federation titanium has a reduced rate that makes it
        // a worse deal than M€, so only use it when M€ can't cover the cost.
        if (this.playerinput.paymentOptions?.lunaTradeFederationTitanium !== true) {
          return true;
        }
        if (rate < this.playerView.thisPlayer.titaniumValue) {
          return false;
        }
      }

      return true;
    },

    /** The card being paid for, in the components that have one (SelectProjectCardToPlay). */
    paymentCard(): CardModel | undefined {
      return (this as unknown as {card?: CardModel}).card;
    },
    getResourceRate(unit: SpendableResource): number {
      switch (unit) {
      case 'steel':
        // Epic Corporations (Vanguard): steel can be worth more for this card.
        return this.paymentCard()?.paymentOverrides?.steelValue ?? this.playerView.thisPlayer.steelValue;
      case 'titanium':
        return this.getTitaniumResourceRate();
      case 'energy':
        // Epic Corporations (Milky Skyway): energy is worth 2 M€ for city cards and the city standard project.
        // Giga Turmoil (Empower policy 1): energy is worth more than 1 M€.
        return this.paymentCard()?.paymentOverrides?.energyValue ??
          this.paymentCard()?.standardProjectCanPayWith?.energyValue ??
          this.playerView.thisPlayer.energyValue ?? DEFAULT_PAYMENT_VALUES[unit];
      case 'plants':
        // Epic Corporations (OmniDrone Labs): plants are worth 2 M€ for science cards.
        // Le Martian and Arboralists: plants pay for anything.
        return this.paymentCard()?.paymentOverrides?.plantsValue ?? this.playerinput.moneyResources?.plants?.value ?? DEFAULT_PAYMENT_VALUES[unit];
      case 'epicResources':
        // Epic Corporations: each corporation resource's value depends on the card.
        return this.paymentCard()?.paymentOverrides?.epicValue ??
          this.paymentCard()?.standardProjectCanPayWith?.epicValue ??
          (this.playerinput.type === 'payment' ? this.playerinput.epicValue : undefined) ?? DEFAULT_PAYMENT_VALUES[unit];
      case 'heat': {
        // Eternity (Venusia): heat pays for standard projects at its own rate.
        const heatValue = this.paymentCard()?.standardProjectCanPayWith?.heatValue;
        return typeof heatValue === 'number' ? heatValue : DEFAULT_PAYMENT_VALUES[unit];
      }
      case 'graphene':
        // Epic Corporations (Carbon Nanosystems): graphene can be worth more.
        return this.paymentCard()?.paymentOverrides?.grapheneValue ?? DEFAULT_PAYMENT_VALUES[unit];
      case 'floaters':
        // Venus Phase 2: floaters paying for Venus standard projects (Negative Mass Fluids makes them worth more).
        return (this.playerinput.type === 'projectCard' ? this.playerinput.floaterValue : undefined) ?? DEFAULT_PAYMENT_VALUES[unit];
      default:
        return this.playerinput.moneyResources?.[unit]?.value ?? DEFAULT_PAYMENT_VALUES[unit];
      }
    },
    getTitaniumResourceRate(): number {
      const paymentOptions = this.playerinput.paymentOptions;
      const titaniumValue = this.playerView.thisPlayer.titaniumValue;
      if (paymentOptions?.titanium !== true &&
        paymentOptions?.lunaTradeFederationTitanium === true) {
        return titaniumValue - 1;
      }
      return titaniumValue;
    },
    getAvailableUnits(): Record<SpendableResource, number> {
      const thisPlayer = this.playerView.thisPlayer;
      const money = this.playerinput.moneyResources;
      const units: Record<SpendableResource, number> = {
        megacredits: thisPlayer.megacredits,
        heat: this.available ? this.available.heat : this.availableHeat(),
        energy: this.available ? this.available.energy : thisPlayer.energy,
        steel: this.available ? this.available.steel : thisPlayer.steel,
        titanium: this.available ? this.available.titanium : thisPlayer.titanium,
        plants: this.available ? this.available.plants : thisPlayer.plants,
        microbes: this.playerinput.microbes,
        floaters: this.playerinput.floaters,
        lunaArchivesScience: this.playerinput.type === 'projectCard' ? this.playerinput.lunaArchivesScience : 0,
        spireScience: this.playerinput.spireScience,
        seeds: this.playerinput.seeds,
        auroraiData: this.playerinput.auroraiData,
        graphene: this.playerinput.graphene,
        kuiperAsteroids: this.playerinput.kuiperAsteroids,
        hephaestusAsteroids: this.playerinput.type === 'projectCard' ? this.playerinput.hephaestusAsteroids : 0,
        propellantOre: this.playerinput.propellantOre,
        shipyardOre: this.playerinput.shipyardOre,
        epicResources: this.playerinput.epicResources ?? 0,
        // Animals on Aeron Genomics that the card uses up can't also pay for it.
        leMartianAnimals: Math.max(0, (money?.leMartianAnimals?.count ?? 0) - (this.card?.additionalProjectCosts?.aeronGenomicsResources ?? 0)),
        arcAnimals: money?.arcAnimals?.count ?? 0,
        elmInfluence: money?.elmInfluence?.count ?? 0,
        tronAdministration: money?.tronAdministration?.count ?? 0,
      };

      // Stratospheric Birds requires discarding one floater from any card.
      // That the card being paid for by the client shows that there's already a spare floater around, and
      // that the server has decided there's enough money to play it.
      //
      // The only floaters that can be used for payment are those on Dirigibles.
      // If you don't have Dirigibles but are still paying for S. Birds,
      // then amount, below would be -1, so the Math.max makes sure it's zero.

      // BTW, this could be managed by some derivative of reserveUnits that took extended resources into account.
      if (this.card?.name === CardName.STRATOSPHERIC_BIRDS) {
        // Find a card other than Dirigibles with floaters.
        // If there is none, then Dirigibles can't use every one.
        if (!thisPlayer.tableau.some((card) => {
          return card.name !== CardName.DIRIGIBLES && getCard(card.name)?.resourceType === CardResource.FLOATER && (card.resources ?? 0) > 0;
        })) {
          units.floaters = Math.max(units.floaters - 1, 0);
        }
      }
      // Soil Enrichment requires discarding one microbe from any card.
      // That the card being paid for by the client shows that there's already a spare microbe around, and
      // that the server has decided there's enough money to play it.
      //
      // The only microbes that can be used for payment are those on Psychrophiles.
      // If you don't have Psychrophiles but are still paying for Soil Enrichment,
      // then amount, below would be -1, so the Math.max makes sure it's zero.

      // BTW, this could be managed by some derivative of reserveUnits that took extended resources into account.
      if (this.card?.name === CardName.SOIL_ENRICHMENT) {
        // Find a card other than Psychrophiles with microbes.
        // If there is none, then Psychrophiles can't use every one.
        if (!thisPlayer.tableau.some((card) => {
          return card.name !== CardName.PSYCHROPHILES && getCard(card.name)?.resourceType === CardResource.MICROBE && (card.resources ?? 0) > 0;
        })) {
          units.microbes = Math.max(units.microbes - 1, 0);
        }
      }
      return units;
    },
    availableHeat(): number {
      const thisPlayer = this.playerView.thisPlayer;
      const stormcraft = thisPlayer.tableau.find((card) => card.name === CardName.STORMCRAFT_INCORPORATED);
      if (stormcraft?.resources !== undefined) {
        return thisPlayer.heat + (stormcraft.resources * 2);
      }
      return thisPlayer.heat;
    },
  },
});
