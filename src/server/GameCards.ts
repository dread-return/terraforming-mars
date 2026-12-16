import {PRELUDE_CARD_MANIFEST} from './cards/prelude/PreludeCardManifest';
import {PROMO_CARD_MANIFEST} from './cards/promo/PromoCardManifest';
import {BASE_CARD_MANIFEST, CORP_ERA_CARD_MANIFEST} from './cards/StandardCardManifests';
import {TURMOIL_CARD_MANIFEST} from './cards/turmoil/TurmoilCardManifest';
import {VENUS_CARD_MANIFEST} from './cards/venusNext/VenusCardManifest';
import {COMMUNITY_CARD_MANIFEST} from './cards/community/CommunityCardManifest';
import {ARES_CARD_MANIFEST} from './cards/ares/AresCardManifest';
import {MOON_CARD_MANIFEST} from './cards/moon/MoonCardManifest';
import {PATHFINDERS_CARD_MANIFEST, PATHFINDERS_SHARED_PRELUDES} from './cards/pathfinders/PathfindersCardManifest';
import {CEO_CARD_MANIFEST} from './cards/ceos/CeoCardManifest';
import {COLONIES_CARD_MANIFEST} from './cards/colonies/ColoniesCardManifest';
import {DELTA_PROJECT_CARD_MANIFEST} from './cards/delta/DeltaProjectCardManifest';
import {EXTRAS_CARD_MANIFEST} from './cards/extras/ExtrasCardManifest';
import {CardManifest, ModuleManifest} from './cards/ModuleManifest';
import {CardName} from '../common/cards/CardName';
import {ICard} from './cards/ICard';
import {CardFactorySpec, isCompatibleWith} from './cards/CardFactorySpec';
import {ALL_MODULE_MANIFESTS} from './cards/AllManifests';
import {GameOptions} from './game/GameOptions';
import {ICorporationCard} from './cards/corporation/ICorporationCard';
import {isIProjectCard, IProjectCard} from './cards/IProjectCard';
import {IStandardProjectCard} from './cards/IStandardProjectCard';
import {newCard} from './createCard';
import {resolveCardName} from '../common/cards/CardRenames';
import {IPreludeCard} from './cards/prelude/IPreludeCard';
import {ICeoCard} from './cards/ceos/ICeoCard';
import {PRELUDE2_CARD_MANIFEST} from './cards/prelude2/Prelude2CardManifest';
import {STAR_WARS_CARD_MANIFEST} from './cards/starwars/StarwarsCardManifest';
import {UNDERWORLD_CARD_MANIFEST} from './cards/underworld/UnderworldCardManifest';
import {BETTERMENTS_CARD_MANIFEST} from './cards/betterments/BettermentsCardManifest';
import {ROB_ANTILLES_CARD_MANIFEST} from './cards/robantilles/RobAntillesCardManifest';
import {SOLARIS_CARD_MANIFEST} from './cards/solaris/SolarisCardManifest';
import {IDES_OF_MARS_CARD_MANIFEST} from './cards/idesofmars/IdesOfMarsCardManifest';
import {NUCLEAR_CARD_MANIFEST} from './cards/nuclear/NuclearCardManifest';
import {VENUS_PHASE_2_CARD_MANIFEST} from './cards/venusphase2/VenusPhase2CardManifest';
import {ETERNITY_CARD_MANIFEST} from './cards/eternity/EternityCardManifest';
import {DOMES_WILDERNESS_CARD_MANIFEST} from './cards/domeswilderness/DomesWildernessCardManifest';
import {INDUSTRIES_CARD_MANIFEST} from './cards/industries/IndustriesCardManifest';
import {POSTLUDES_CARD_MANIFEST} from './cards/postludes/PostludesCardManifest';
import {HIGH_ORBIT_CARD_MANIFEST} from './cards/highorbit/HighOrbitCardManifest';
import {MERCURY_CARD_MANIFEST} from './cards/mercury/MercuryCardManifest';
import {EPIC_CARD_MANIFEST} from './cards/epic/EpicCardManifest';
import {FRENCH_OPEN_CARD_MANIFEST} from './cards/frenchopen/FrenchOpenCardManifest';
import {IActCard, isActCard} from './mercury/ActCard';
import {HELD_OUT_ACTS} from '../common/mercury/MercuryCards';
import {HELD_OUT_POSTLUDES, HIGH_ORBIT_POSTLUDES, isPostludeName} from '../common/postludes/Postludes';

/**
 * Returns the cards available to a game based on its `GameOptions`.
 *
 * It only includes manifests appropriate to the modules for the game,
 * and considers the banned cards, and extra-module compatibility
 * (e.g. cards in one module that can't be played without another one.)
 *
 * Therefore, this is only used when constructing a brand new instance.
 *
 * ... and one other place. When trying to determine the available standard
 * projects for a game.
 */
/** Cards taken out of the game (see CardFactorySpec.retired). They stay loadable for saved games. */
function isRetired(name: CardName): boolean {
  return ALL_MODULE_MANIFESTS.some((manifest) =>
    (['corporationCards', 'projectCards', 'preludeCards', 'ceoCards'] as const).some((key) =>
      (manifest[key] as Partial<Record<CardName, CardFactorySpec<ICard>>> | undefined)?.[name]?.retired === true));
}

export class GameCards {
  private readonly gameOptions: GameOptions;
  private readonly moduleManifests: Array<ModuleManifest>;

  public constructor(gameOptions: GameOptions) {
    this.gameOptions = gameOptions;

    const e = gameOptions.expansions;
    // Fork: the manifests in deck order (as upstream's DECK_MODULE_ORDER), plus the fork's modules and options.
    const manifests: Array<[boolean, ModuleManifest]> = [
      [true, BASE_CARD_MANIFEST],
      [e.corpera, CORP_ERA_CARD_MANIFEST],
      [e.prelude, PRELUDE_CARD_MANIFEST],
      [e.prelude2, PRELUDE2_CARD_MANIFEST],
      [e.venus, VENUS_CARD_MANIFEST],
      [e.colonies, COLONIES_CARD_MANIFEST],
      [e.turmoil, TURMOIL_CARD_MANIFEST],
      [e.ares, ARES_CARD_MANIFEST],
      [e.promo, PROMO_CARD_MANIFEST],
      [e.community, COMMUNITY_CARD_MANIFEST],
      [e.moon, MOON_CARD_MANIFEST],
      [e.pathfinders, PATHFINDERS_CARD_MANIFEST],
      // Fork: the Pathfinders Research Grant and Valuable Gases replace the retired community ones.
      [e.community && !e.pathfinders, PATHFINDERS_SHARED_PRELUDES],
      [e.ceo, CEO_CARD_MANIFEST],
      [e.starwars, STAR_WARS_CARD_MANIFEST],
      [e.underworld, UNDERWORLD_CARD_MANIFEST],
      [e.deltaProject, DELTA_PROJECT_CARD_MANIFEST],
      [e.extras, EXTRAS_CARD_MANIFEST],
      [e.betterments, BETTERMENTS_CARD_MANIFEST],
      [e.robantilles, ROB_ANTILLES_CARD_MANIFEST],
      [e.solaris, SOLARIS_CARD_MANIFEST],
      [e.idesofmars, IDES_OF_MARS_CARD_MANIFEST],
      [e.nuclear, NUCLEAR_CARD_MANIFEST],
      [e.venusphase2, VENUS_PHASE_2_CARD_MANIFEST],
      [e.eternity, ETERNITY_CARD_MANIFEST],
      [e.industries, INDUSTRIES_CARD_MANIFEST],
      [gameOptions.domesWilderness, DOMES_WILDERNESS_CARD_MANIFEST],
      [e.postludes, POSTLUDES_CARD_MANIFEST],
      [e.highorbit, HIGH_ORBIT_CARD_MANIFEST],
      [e.mercury, MERCURY_CARD_MANIFEST],
      // Epic Corporations (fan set). Corporations that need another expansion say so in their compatibility.
      [e.epic, EPIC_CARD_MANIFEST],
      // French Open (fan set). Cards that need another expansion say so in their compatibility.
      [e.frenchopen, FRENCH_OPEN_CARD_MANIFEST],
    ];

    this.moduleManifests = manifests
      .filter(([option, _manifest]) => option === true)
      .map(([_option, manifest]) => manifest);
  }

  private instantiate<T extends ICard>(manifest: CardManifest<T>): Array<T> {
    return CardManifest.values(manifest)
      .filter((factory) => factory.instantiate !== false)
      .filter((factory) => factory.retired !== true)
      .filter((factory) => isCompatibleWith(factory, this.gameOptions))
      .map((factory) => new factory.Factory());
  }

  public getProjectCards() {
    const cards = this.getCards<IProjectCard>('projectCards');
    this.addCustomCards(cards, this.gameOptions.includedCards);
    // Solaris (GIGA) reprints the promo Self-Replicating Robots, so it joins the deck when Solaris is on.
    if (this.gameOptions.expansions.solaris && !this.gameOptions.bannedCards.includes(CardName.SELF_REPLICATING_ROBOTS)) {
      this.addCustomCards(cards, [CardName.SELF_REPLICATING_ROBOTS]);
    }
    // Postludes have their own deck.
    return cards.filter(isIProjectCard).filter((card) => !isPostludeName(card.name));
  }

  /** Mercury vs Mars: the Act cards. They have their own deck, and are never project cards. */
  public getActCards(): Array<IActCard> {
    if (!this.gameOptions.expansions.mercury) {
      return [];
    }
    return this.getCards<IProjectCard>('projectCards')
      .filter(isActCard)
      .filter((card) => !HELD_OUT_ACTS.has(card.name));
  }

  /** The postludes that are dealt in this game. Empty when Postludes are not in the game. */
  public getPostludeCards(): Array<IProjectCard> {
    if (!this.gameOptions.expansions.postludes) {
      return [];
    }
    return this.getCards<IProjectCard>('projectCards')
      .filter(isIProjectCard)
      .filter((card) => isPostludeName(card.name) && !HELD_OUT_POSTLUDES.has(card.name))
      // Ore Refinery needs the infrastructure tag and ore from High Orbit.
      .filter((card) => this.gameOptions.expansions.highorbit || !HIGH_ORBIT_POSTLUDES.has(card.name));
  }
  public getStandardProjects() {
    return this.getCards<IStandardProjectCard>('standardProjects');
  }
  public getCorporationCards(): Array<ICorporationCard> {
    return this.getCustomCards<ICorporationCard>(this.gameOptions.customCorporationsList) ??
      this.getCards<ICorporationCard>('corporationCards')
        .filter((card) => card.name !== CardName.BEGINNER_CORPORATION);
  }
  public getPreludeCards() {
    let preludes = this.getCustomCards<IPreludeCard>(this.gameOptions.customPreludes);
    if (!preludes) {
      preludes = this.getCards<IPreludeCard>('preludeCards');
      // https://github.com/terraforming-mars/terraforming-mars/issues/2833
      // Make Valley Trust playable even when Preludes is out of the game
      // by preparing a deck of preludes.
      if (preludes.length === 0) {
        preludes = this.instantiate(PRELUDE_CARD_MANIFEST.preludeCards);
      }
    }

    if (this.gameOptions.twoCorpsVariant) {
      // As each player who doesn't have Merger is dealt Merger in SelectInitialCards.ts,
      // remove it from the deck to avoid possible conflicts (e.g. Valley Trust / New Partner)
      preludes = preludes.filter((c) => c.name !== CardName.MERGER);
    }
    // Every player is dealt Delta Project during game setup, so it never belongs in the deck.
    return preludes.filter((c) => c.name !== CardName.DELTA_PROJECT);
  }

  public getCeoCards() {
    return this.getCustomCards<ICeoCard>(this.gameOptions.customCeos) ??
      this.getCards<ICeoCard>('ceoCards');
  }

  /**
   * Instantiate every card in `customList` and add them to `cards` (except those that already exist in `cards`),
   */
  private addCustomCards<T extends ICard>(cards: Array<T>, customCards: ReadonlyArray<CardName> = []): void {
    for (const cardName of customCards) {
      const canonicalName = resolveCardName(cardName);
      if (cards.findIndex((c) => c.name === canonicalName) > -1) {
        continue;
      }
      const card = newCard(cardName);
      cards.push(<T> card);
    }
  }

  /*
   * Instantiates the cards named in `customCards`, or `undefined` when `customCards` is empty.
   */
  private getCustomCards<T extends ICard>(customCards: ReadonlyArray<CardName>) {
    if (customCards.length === 0) {
      return undefined;
    }
    const names = new Set(customCards.map(resolveCardName).filter((name) => !isRetired(name)));
    return Array.from(names, (name) => <T> newCard(name));
  }

  /*
   * Instantiates the `cardManifestName` cards from every module enabled in this game.
   *
   * Excludes cards that are incompatible with the game options, banned, or replaced by another module.
   */
  private getCards<T extends ICard>(cardManifestName: keyof ModuleManifest) : Array<T> {
    const cards: Array<T> = [];
    for (const moduleManifest of this.moduleManifests) {
      // a bit of a hack, but since this is a private API, this is reasonable.
      const cardManifest: CardManifest<T> = moduleManifest[cardManifestName] as CardManifest<T>;
      cards.push(...this.instantiate(cardManifest));
    }

    const filtered = cards.filter((card) => {
      // Remove banned cards
      if (this.gameOptions.bannedCards.includes(card.name)) {
        return false;
      }

      // Remove cards that are replaced by new versions in other manifests
      for (const manifest of this.moduleManifests) {
        if (manifest.cardsToRemove.has(card.name)) {
          return false;
        }
      }

      return true;
    });
    return filtered;
  }
}
