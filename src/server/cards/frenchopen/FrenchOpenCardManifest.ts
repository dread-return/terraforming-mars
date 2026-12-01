import {CardName} from '../../../common/cards/CardName';
import {ModuleManifest} from '../ModuleManifest';
import {Burners} from './Burners';
import {ProjectIncubator} from './ProjectIncubator';
import {Landscaper} from './Landscaper';
import {PlanningRestriction} from './PlanningRestriction';
import {BathsOfOlympus} from './BathsOfOlympus';
import {HydraulicCity} from './HydraulicCity';
import {MassiveEvaporation} from './MassiveEvaporation';
import {OptimizedIrrigation} from './OptimizedIrrigation';
import {HeatNetwork} from './HeatNetwork';
import {ShareholdersMeeting} from './ShareholdersMeeting';
import {PublicContractDistribution} from './PublicContractDistribution';
import {JouleEffect} from './JouleEffect';
import {InvestmentInResearch} from './InvestmentInResearch';
import {ShootingStarRain} from './ShootingStarRain';
import {Retroforming} from './Retroforming';
import {ResidenceTax} from './ResidenceTax';
import {Compromise} from './Compromise';
import {IndustrialEspionage} from './IndustrialEspionage';
import {IndustrialGenerators} from './IndustrialGenerators';
import {FirstColony} from './FirstColony';
import {EbonyProject} from './EbonyProject';
import {CommercialProspecting} from './CommercialProspecting';
import {SecondChance} from './SecondChance';
import {Desertron} from './Desertron';
import {GreenPower} from './GreenPower';
import {ThievesGuild} from './ThievesGuild';
import {WorkersGuild} from './WorkersGuild';
import {Ludophiles} from './Ludophiles';
import {GreenSun} from './GreenSun';
import {WorldSeriesOfMars} from './WorldSeriesOfMars';

/**
 * French Open (fan set): cards designed by winners of the French Terraforming Mars championship.
 * A card that deals with another expansion only joins the deck with it (see `compatibility`).
 * Preludes are only dealt with Prelude, as usual.
 */
export const FRENCH_OPEN_CARD_MANIFEST = new ModuleManifest({
  module: 'frenchopen',
  projectCards: {
    [CardName.BURNERS]: {Factory: Burners},
    [CardName.PROJECT_INCUBATOR]: {Factory: ProjectIncubator},
    [CardName.LANDSCAPER]: {Factory: Landscaper},
    [CardName.PLANNING_RESTRICTION]: {Factory: PlanningRestriction},
    [CardName.BATHS_OF_OLYMPUS]: {Factory: BathsOfOlympus},
    [CardName.HYDRAULIC_CITY]: {Factory: HydraulicCity},
    [CardName.MASSIVE_EVAPORATION]: {Factory: MassiveEvaporation},
    [CardName.OPTIMIZED_IRRIGATION]: {Factory: OptimizedIrrigation},
    [CardName.HEAT_NETWORK]: {Factory: HeatNetwork},
    [CardName.SHAREHOLDERS_MEETING]: {Factory: ShareholdersMeeting},
    [CardName.PUBLIC_CONTRACT_DISTRIBUTION]: {Factory: PublicContractDistribution},
    [CardName.JOULE_EFFECT]: {Factory: JouleEffect},
    [CardName.INVESTMENT_IN_RESEARCH]: {Factory: InvestmentInResearch},
    [CardName.SHOOTING_STAR_RAIN]: {Factory: ShootingStarRain},
    [CardName.RETROFORMING]: {Factory: Retroforming},
    [CardName.RESIDENCE_TAX]: {Factory: ResidenceTax},
  },
  preludeCards: {
    [CardName.COMPROMISE]: {Factory: Compromise},
    // Plays a prelude other players discarded.
    [CardName.INDUSTRIAL_ESPIONAGE]: {Factory: IndustrialEspionage, compatibility: 'prelude'},
    [CardName.INDUSTRIAL_GENERATORS]: {Factory: IndustrialGenerators},
    // Places a colony and gives a trade fleet.
    [CardName.FIRST_COLONY]: {Factory: FirstColony, compatibility: 'colonies'},
    [CardName.EBONY_PROJECT]: {Factory: EbonyProject},
    [CardName.COMMERCIAL_PROSPECTING]: {Factory: CommercialProspecting},
    [CardName.SECOND_CHANCE]: {Factory: SecondChance},
  },
  corporationCards: {
    [CardName.DESERTRON]: {Factory: Desertron},
    [CardName.GREENPOWER]: {Factory: GreenPower},
    [CardName.THIEVES_GUILD]: {Factory: ThievesGuild},
    [CardName.WORKERS_GUILD]: {Factory: WorkersGuild},
    [CardName.LUDOPHILES]: {Factory: Ludophiles},
    [CardName.GREEN_SUN]: {Factory: GreenSun},
    [CardName.WORLD_SERIES_OF_MARS]: {Factory: WorldSeriesOfMars},
  },
});
