import {CardName} from '../../../common/cards/CardName';
import {CapitalAres} from './CapitalAres';
import {CommercialDistrictAres} from './CommercialDistrictAres';
import {EcologicalZoneAres} from './EcologicalZoneAres';
import {GreatDamAres} from './GreatDamAres';
import {IndustrialCenterAres} from './IndustrialCenterAres';
import {LavaFlowsAres} from './LavaFlowsAres';
import {MagneticFieldGeneratorsAres} from './MagneticFieldGeneratorsAres';
import {MiningAreaAres} from './MiningAreaAres';
import {MiningRightsAres} from './MiningRightsAres';
import {MoholeAreaAres} from './MoholeAreaAres';
import {NaturalPreserveAres} from './NaturalPreserveAres';
import {NuclearZoneAres} from './NuclearZoneAres';
import {RestrictedAreaAres} from './RestrictedAreaAres';

/*
 * Fork (Leo, 2026-12-01): every official card that has an Ares version uses that version in
 * every game, under the base card's name. These classes are what the base and Corporate Era
 * manifests build for those names. The Ares (and promo) versions are retired, and the tiles'
 * adjacency bonuses count without Ares (ADJACENCY_TILES_WITHOUT_ARES); Nuclear Zone's 2 M€
 * adjacency cost does too. Deimos Down is done the same way in base/DeimosDown.ts.
 */

export class CapitalAresEverywhere extends CapitalAres {
  constructor() {
    super(CardName.CAPITAL);
  }
}

export class CommercialDistrictAresEverywhere extends CommercialDistrictAres {
  constructor() {
    super(CardName.COMMERCIAL_DISTRICT);
  }
}

export class EcologicalZoneAresEverywhere extends EcologicalZoneAres {
  constructor() {
    super(CardName.ECOLOGICAL_ZONE);
  }
}

export class IndustrialCenterAresEverywhere extends IndustrialCenterAres {
  constructor() {
    super(CardName.INDUSTRIAL_CENTER);
  }
}

export class LavaFlowsAresEverywhere extends LavaFlowsAres {
  constructor() {
    super(CardName.LAVA_FLOWS);
  }
}

export class MiningAreaAresEverywhere extends MiningAreaAres {
  constructor() {
    super(CardName.MINING_AREA);
  }
}

export class MiningRightsAresEverywhere extends MiningRightsAres {
  constructor() {
    super(CardName.MINING_RIGHTS);
  }
}

export class MoholeAreaAresEverywhere extends MoholeAreaAres {
  constructor() {
    super(CardName.MOHOLE_AREA);
  }
}

export class NaturalPreserveAresEverywhere extends NaturalPreserveAres {
  constructor() {
    super(CardName.NATURAL_PRESERVE);
  }
}

export class NuclearZoneAresEverywhere extends NuclearZoneAres {
  constructor() {
    super(CardName.NUCLEAR_ZONE);
  }
}

export class RestrictedAreaAresEverywhere extends RestrictedAreaAres {
  constructor() {
    super(CardName.RESTRICTED_AREA);
  }
}

export class GreatDamAresEverywhere extends GreatDamAres {
  constructor() {
    super(CardName.GREAT_DAM);
  }
}

export class MagneticFieldGeneratorsAresEverywhere extends MagneticFieldGeneratorsAres {
  constructor() {
    super(CardName.MAGNETIC_FIELD_GENERATORS);
  }
}
