<template>
  <div id="create-game" class="create-game">
    <h1><span v-i18n>{{ constants.APP_NAME }}</span> — <span v-i18n>Create New Game</span></h1>
    <div class="create-game-form create-game-panel create-game--block">
      <RecommendedSetups :activeId="activeSetupId" @apply="applyRecommendedSetup" />

      <div class="create-game-options">
        <div class="create-game-page-container">
          <div class="create-game-page-column">
            <h4 v-i18n>№ of Players</h4>
            <div v-for="pCount in [1,2,3,4,5,6]" :key="pCount">
              <input type="radio" :value="pCount" name="playersCount" v-model="playersCount" :id="pCount+'-radio'">
              <label :for="pCount+'-radio'">
                {{ getPlayersCountText(pCount) }}
              </label>
            </div>
          </div>

          <div class="create-game-page-column create-game-page-column--expansions">
            <!--
              The official expansions take the first column under "Expansions". The fan-made ones start the next column,
              under "Fan Expansions", and go on in more columns when they are taller than the screen, see expansionRows.
            -->
            <div ref="expansionsGrid" class="create-game-expansions-grid" :style="{'--expansion-rows': expansionRows, '--fan-columns': fanColumns}">
              <h4 class="create-game-expansions-heading" v-i18n>Expansions</h4>

              <div class="create-game-expansions-official" ref="officialExpansions">
                <input type="checkbox" name="allOfficialExpansions" id="allOfficialExpansions-checkbox" v-model="allOfficialExpansions">
                <label for="allOfficialExpansions-checkbox">
                  <span v-i18n>All</span>
                </label>

                <input type="checkbox" name="corporateEra" id="corporateEra-checkbox" v-model="expansions.corpera">
                <label for="corporateEra-checkbox" class="expansion-button">
                  <div class="create-game-expansion-icon expansion-icon-CE"></div>
                  <span v-i18n>Corporate Era</span>
                </label>

                <input type="checkbox" name="prelude" id="prelude-checkbox" v-model="expansions.prelude">
                <label for="prelude-checkbox" class="expansion-button">
                  <div class="create-game-expansion-icon expansion-icon-prelude"></div>
                  <span v-i18n>Prelude</span>
                </label>

                <input type="checkbox" name="prelude2" id="prelude2-checkbox" v-model="expansions.prelude2">
                <label for="prelude2-checkbox" class="expansion-button">
                  <div class="create-game-expansion-icon expansion-icon-prelude2"></div>
                  <span v-i18n>Prelude 2</span>
                </label>

                <input type="checkbox" name="venusNext" id="venusNext-checkbox" v-model="expansions.venus">
                <label for="venusNext-checkbox" class="expansion-button">
                  <div class="create-game-expansion-icon expansion-icon-venus"></div>
                  <span v-i18n>Venus Next</span>
                </label>

                <input type="checkbox" name="colonies" id="colonies-checkbox" v-model="expansions.colonies">
                <label for="colonies-checkbox" class="expansion-button">
                  <div class="create-game-expansion-icon expansion-icon-colony"></div>
                  <span v-i18n>Colonies</span>
                </label>

                <template v-if="expansions.colonies">
                  <input type="checkbox" v-model="coloniesTradeFleetProject" id="coloniesTradeFleetProject-checkbox">
                  <label for="coloniesTradeFleetProject-checkbox">
                    <span v-i18n>Trade Fleet Standard Project</span>&nbsp;<a :href="wikiUrls.tradeFleetProject" class="tooltip" v-i18n data-tooltip="Buy trade fleets for 20, 25 and 30 M€. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
                  </label>
                </template>

                <input type="checkbox" name="turmoil" id="turmoil-checkbox" v-model="expansions.turmoil">
                <label for="turmoil-checkbox" class="expansion-button">
                  <div class="create-game-expansion-icon expansion-icon-turmoil"></div>
                  <span v-i18n>Turmoil</span>
                </label>

                <template v-if="expansions.turmoil">
                  <input type="checkbox" v-model="gigaTurmoil" id="gigaTurmoil-checkbox">
                  <label for="gigaTurmoil-checkbox">
                    <div class="create-game-expansion-icon expansion-icon-turmoil"></div>
                    <span v-i18n>Giga Turmoil</span>&nbsp;<a :href="wikiUrls.gigaTurmoil" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                  </label>

                  <input type="checkbox" v-model="crises" id="crises-checkbox">
                  <label for="crises-checkbox">
                    <div class="create-game-expansion-icon expansion-icon-turmoil"></div>
                    <span v-i18n>Crises</span>&nbsp;<a :href="wikiUrls.crises" class="tooltip" v-i18n data-tooltip="Three crises hidden in the global events. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
                  </label>

                  <input type="checkbox" name="politicalAgendas" id="politicalAgendas-checkbox" :checked="isPoliticalAgendasExtensionEnabled === true" :disabled="gigaTurmoil" @change="politicalAgendasExtensionToggle()">
                  <label for="politicalAgendas-checkbox" :title="gigaTurmoil ? 'Giga Turmoil comes with its own agendas, so they are always on' : undefined">
                    <div class="create-game-expansion-icon expansion-icon-agendas"></div>
                    <span v-i18n>Agendas</span>&nbsp;<a href="https://www.notion.so/Political-Agendas-8c6b0b018a884692be29b3ef44b340a9" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                  </label>

                  <div class="create-game-page-column-row" v-if="isPoliticalAgendasExtensionEnabled">
                    <div>
                      <input type="radio" name="agendaStyle" v-model="politicalAgendasExtension" :value="getPoliticalAgendasExtensionAgendaStyle('random')" :disabled="gigaTurmoil" id="randomAgendaStyle-radio">
                      <label class="label-agendaStyle agendaStyle-random" for="randomAgendaStyle-radio">
                        <span class="agendas-text" v-i18n>{{ getPoliticalAgendasExtensionAgendaStyle('random') }}</span>
                      </label>
                    </div>

                    <div>
                      <input type="radio" name="agendaStyle" v-model="politicalAgendasExtension" :value="getPoliticalAgendasExtensionAgendaStyle('chairman')" :disabled="gigaTurmoil" id="chairmanAgendaStyle-radio">
                      <label class="label-agendaStyle agendaStyle-chairman" for="chairmanAgendaStyle-radio">
                        <span class="agendas-text" v-i18n>{{ getPoliticalAgendasExtensionAgendaStyle('chairman') }}</span>
                      </label>
                    </div>
                  </div>
                </template>

                <input type="checkbox" name="promo" id="promo-checkbox" v-model="expansions.promo">
                <label for="promo-checkbox" class="expansion-button">
                  <div class="create-game-expansion-icon expansion-icon-promo"></div>
                  <span v-i18n>Promos</span>&nbsp;<a :href="wikiUrls.promo" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                </label>
              </div>

              <h4 class="create-game-expansions-heading create-game-fan-heading" v-i18n>Fan Expansions</h4>

              <input type="checkbox" name="allFanExpansions" id="allFanExpansions-checkbox" v-model="allFanExpansions">
              <label for="allFanExpansions-checkbox">
                <span v-i18n>All</span>
              </label>

              <input type="checkbox" name="epicCorporations" id="epicCorporations-checkbox" v-model="expansions.epic">
              <label for="epicCorporations-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-epic"></div>
                <span v-i18n>Epic Corporations</span>&nbsp;<span class="tooltip" v-i18n data-tooltip="Fan set: over 200 extra corporations. Ticks Prelude, Venus Next, Colonies, Turmoil and Pathfinders, which some of them need. Untick any of those and only the corporations that need it are left out.">&#9432;</span>
              </label>

              <input type="checkbox" name="ares" id="ares-checkbox" v-model="expansions.ares">
              <label for="ares-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-ares"></div>
                <span v-i18n>Ares</span>&nbsp;<a :href="wikiUrls.ares" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <template v-if="expansions.ares">
                <input type="checkbox" v-model="aresExtremeVariant" id="aresExtremeVariantVariant-checkbox">
                <label for="aresExtremeVariantVariant-checkbox">
                  <div class="create-game-expansion-icon expansion-icon-ares"></div>
                  <span v-i18n>Extreme</span> &nbsp;<a :href="wikiUrls.aresExtreme" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                </label>
              </template>

              <input type="checkbox" name="community" id="communityCards-checkbox" v-model="expansions.community">
              <label for="communityCards-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-community"></div>
                <span v-i18n>Community</span>&nbsp;<a :href="wikiUrls.community" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="themoon" id="themoon-checkbox" v-model="expansions.moon">
              <label for="themoon-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-themoon"></div>
                <span v-i18n>The Moon</span>&nbsp;<a :href="wikiUrls.moon" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <template v-if="expansions.moon">
                <input type="checkbox" v-model="moonStandardProjectVariant" id="moonStandardProjectVariant2-checkbox">
                <label for="moonStandardProjectVariant2-checkbox">
                  <span v-i18n>Standard Project Variant #2</span>&nbsp;<a :href="wikiUrls.moonStandardProjectVariant" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                </label>

                <input type="checkbox" v-model="moonStandardProjectVariant1" id="moonStandardProjectVariant1-checkbox">
                <label for="moonStandardProjectVariant1-checkbox">
                  <span v-i18n>Standard Project Variant #1</span>&nbsp;<a :href="wikiUrls.moonStandardProjectVariant" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                </label>
              </template>


              <input type="checkbox" name="pathfinders" id="pathfinders-checkbox" v-model="expansions.pathfinders">
              <label for="pathfinders-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-pathfinders"></div>
                <span v-i18n>Pathfinders</span>&nbsp;<a :href="wikiUrls.pathfinders" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <!-- Venus Phase 2's Venus track replaces the Alt. Venus board. -->
              <template v-if="expansions.venus && !expansions.venusphase2">
                <input type="checkbox" v-model="altVenusBoard" id="altVenusBoard-checkbox">
                <label for="altVenusBoard-checkbox">
                  <span v-i18n>Alt. Venus Board</span> &nbsp;<a :href="wikiUrls.alternativeVenusBoard" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                </label>
              </template>

              <input type="checkbox" name="ceo" id="ceo-checkbox" v-model="expansions.ceo">
              <label for="ceo-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-ceo"></div>
                <span v-i18n>CEOs</span>&nbsp;<a :href="wikiUrls.ceo" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="starwars" id="starwars-checkbox" v-model="expansions.starwars">
              <label for="starwars-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-starwars"></div>
                <span v-i18n>Star Wars</span><span> </span>&nbsp;<a :href="wikiUrls.starwars" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="ceo" id="underworld-checkbox" v-model="expansions.underworld">
              <label for="underworld-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-underworld"></div>
                <span v-i18n>Underworld 2</span><span></span>&nbsp;<a :href="wikiUrls.underworld" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="deltaProject" id="deltaProject-checkbox" v-model="expansions.deltaProject">
              <label for="deltaProject-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-deltaProject"></div>
                <span v-i18n>Delta Project</span>&nbsp;<span title="Alpha — work in progress">(&#945;)</span><span></span>&nbsp;<a :href="wikiUrls.deltaProject" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="betterments" id="betterments-checkbox" v-model="expansions.betterments">
              <label for="betterments-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-betterments"></div>
                <span v-i18n>Corporate Betterments</span><span></span>&nbsp;<a :href="wikiUrls.betterments" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="robantilles" id="robantilles-checkbox" v-model="expansions.robantilles">
              <label for="robantilles-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-robantilles"></div>
                <span v-i18n>Rob Antilles</span><span></span>&nbsp;<a :href="wikiUrls.robantilles" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="solaris" id="solaris-checkbox" v-model="expansions.solaris">
              <label for="solaris-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-solaris"></div>
                <span v-i18n>Solaris</span><span></span>&nbsp;<a :href="wikiUrls.solaris" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="idesofmars" id="idesofmars-checkbox" v-model="expansions.idesofmars">
              <label for="idesofmars-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-idesofmars"></div>
                <span v-i18n>Ides of Mars</span><span></span>&nbsp;<a :href="wikiUrls.idesofmars" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="nuclear" id="nuclear-checkbox" v-model="expansions.nuclear">
              <label for="nuclear-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-nuclear"></div>
                <span v-i18n>Nuclear</span><span></span>&nbsp;<a :href="wikiUrls.nuclear" class="tooltip" v-i18n data-tooltip="The radioactive tag, radiation and the contamination track, which places Nuclear Zones, with 78 cards and 6 preludes. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <template v-if="expansions.nuclear">
                <input type="checkbox" v-model="altContaminationTrack" id="altContaminationTrack-checkbox">
                <label for="altContaminationTrack-checkbox">
                  <span v-i18n>Alt. Contamination track</span>
                </label>
              </template>

              <input type="checkbox" name="venusphase2" id="venusphase2-checkbox" v-model="expansions.venusphase2">
              <label for="venusphase2-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-venusphase2"></div>
                <span v-i18n>Venus Phase 2</span><span></span>&nbsp;<a :href="wikiUrls.venusphase2" class="tooltip" v-i18n data-tooltip="The Venus map with three Venus standard projects, a longer Venus track and 44 Venus cards. Needs Venus Next, which is ticked with it. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="eternity" id="eternity-checkbox" v-model="expansions.eternity">
              <label for="eternity-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-eternity"></div>
                <span v-i18n>Eternity</span><span></span>&nbsp;<a :href="wikiUrls.eternity" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="mercury" id="mercury-checkbox" v-model="expansions.mercury">
              <label for="mercury-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-mercury"></div>
                <span v-i18n>Mercury vs Mars</span><span></span>&nbsp;<a :href="wikiUrls.mercury" class="tooltip" v-i18n data-tooltip="Fan expansion: the Mercury board, Act cards (Treaties and Rivalries) developed with assets, and 48 new cards. Needs Colonies and Turmoil, which are ticked with it. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
              </label>

              <input type="checkbox" name="frenchopen" id="frenchopen-checkbox" v-model="expansions.frenchopen">
              <label for="frenchopen-checkbox" class="expansion-button">
                <div class="create-game-expansion-icon expansion-icon-frenchopen"></div>
                <span v-i18n>French Open</span><span></span>&nbsp;<a :href="wikiUrls.frenchOpen" class="tooltip" v-i18n data-tooltip="Fan cards from the French championship: 15 project cards, 7 corporations and 6 preludes. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </div>
          </div>

          <div class="create-game-page-column">
            <h4 v-i18n>Options</h4>
            <BoardSelector v-model:boards="boards" v-model:shuffleMap="shuffleMapOption" />

            <input type="checkbox" name="industries" id="industries-checkbox" v-model="expansions.industries">
            <label for="industries-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-industries"></div>
              <span v-i18n>Industries</span><span></span>&nbsp;<a :href="wikiUrls.industries" class="tooltip" v-i18n data-tooltip="Seven standard projects that build industry tiles, raise a production and spread resources around the tile. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" v-model="domesWilderness" id="domesWilderness-checkbox">
            <label for="domesWilderness-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-domeswilderness"></div>
              <span v-i18n>Domes and Wilderness</span>&nbsp;<a :href="wikiUrls.domesWilderness" class="tooltip" v-i18n data-tooltip="Adds the Dome (20 M€) and Wilderness (23 M€) standard projects, which upgrade one of your cities or greeneries. Cards and effects that place a city or greenery can upgrade instead. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" name="postludes" id="postludes-checkbox" v-model="expansions.postludes">
            <label for="postludes-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-postludes"></div>
              <span v-i18n>Postludes</span><span></span>&nbsp;<a :href="wikiUrls.postludes" class="tooltip" v-i18n data-tooltip="Upgrades for your cities, greeneries and oceans, earned on the individual tracks, at 25 and 35 TR, in generation 7 and by funding awards. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" name="highorbit" id="highorbit-checkbox" v-model="expansions.highorbit">
            <label for="highorbit-checkbox" class="expansion-button">
              <div class="create-game-expansion-icon expansion-icon-highorbit"></div>
              <span v-i18n>High Orbit</span><span></span>&nbsp;<a :href="wikiUrls.highorbit" class="tooltip" v-i18n data-tooltip="Infrastructures (Epic rules): six stacks of silver cards bought with titanium from a menu above the standard projects, plus five corporations. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <label for="startingCorpNum-checkbox">
              <input type="number" class="create-game-corporations-count" value="2" min="1" :max="8" v-model="startingCorporations" id="startingCorpNum-checkbox">
              <span v-i18n>Starting Corporations</span>
            </label>

            <template v-if="expansions.prelude">
              <label for="startingPreludeENum-checkbox">
                <div class="create-game-expansion-icon expansion-icon-prelude"></div>
                <input type="number" class="create-game-corporations-count" value="4" min="4" :max="8" v-model="startingPreludes" id="startingPreludeNum-checkbox">
                <span v-i18n>Starting Preludes</span>
              </label>
            </template>

            <template v-if="expansions.ceo">
              <label for="startingCEONum-checkbox">
                <div class="create-game-expansion-icon expansion-icon-ceo"></div>
                <input type="number" class="create-game-corporations-count" value="3" min="1" :max="6" v-model="startingCeos" id="startingCEONum-checkbox">
                <span v-i18n>Starting CEOs</span>
              </label>
            </template>

            <input type="checkbox" v-model="solarPhaseOption" id="WGT-checkbox">
            <label for="WGT-checkbox">
              <span v-i18n>World Government Terraforming</span>&nbsp;<a :href="wikiUrls.worldGovernmentTerraforming" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" v-model="extraOceans" id="extraOceans-checkbox">
            <label for="extraOceans-checkbox">
              <span v-i18n>Extra oceans</span>&nbsp;<a :href="wikiUrls.extraOceans" class="tooltip" v-i18n data-tooltip="Epic variant: oceans can still be placed after the required number is reached (no TR, everything else as usual). Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" v-model="heatAtMaxTemperature" id="heatAtMaxTemperature-checkbox">
            <label for="heatAtMaxTemperature-checkbox">
              <span v-i18n>Heat as M€ at max temperature</span>&nbsp;<a :href="wikiUrls.heatAtMaxTemperature" class="tooltip" v-i18n data-tooltip="Epic variant: once the temperature is maxed, everyone may use heat as M€, like Helion. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" v-model="passOrder" id="passOrder-checkbox">
            <label for="passOrder-checkbox">
              <span v-i18n>Players' order by passing</span>&nbsp;<a :href="wikiUrls.passOrder" class="tooltip" v-i18n data-tooltip="Epic variant: the first player marker doesn't move each generation. Instead, players take turns in the order they passed the generation before: first to pass goes first. Cards like Space Wargames still make their owner first. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" v-model="epicGlaciers" id="epicGlaciers-checkbox">
            <label for="epicGlaciers-checkbox">
              <span v-i18n>Glaciers</span>&nbsp;<a :href="wikiUrls.epicGlaciers" class="tooltip" v-i18n data-tooltip="Epic variant: oceans placed below 0 °C are glaciers. Each temperature raise above 0 °C melts one (1 plant to you, 1 plant per adjacent tile to its owner). Raising the temperature below 0 °C, you may melt a glacier instead. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <template v-if="playersCount === 1">
              <input type="checkbox" v-model="soloTR" id="soloTR-checkbox">
              <label for="soloTR-checkbox">
                <span v-i18n>63 TR solo mode</span>&nbsp;<a :href="wikiUrls.trSoloMode" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </template>

            <!-- <input type="checkbox" v-model="beginnerOption" id="beginnerOption-checkbox">
            <label for="beginnerOption-checkbox">
              <span v-i18n>Beginner Options</span>
            </label> -->

            <input type="checkbox" v-model="showTimers" id="timer-checkbox">
            <label for="timer-checkbox">
              <span v-i18n>Show timers</span>
            </label>

            <input type="checkbox" v-model="escapeVelocityMode" id="escapevelocity-checkbox">
            <label for="escapevelocity-checkbox">
              <div class="create-game-expansion-icon expansion-icon-escape-velocity"></div>
              <span v-i18n>Escape Velocity</span>&nbsp;<a :href="wikiUrls.escapeVelocity" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <label for="escapeThreshold-checkbox" v-show="escapeVelocityMode">
              <span v-i18n>After</span><span>&nbsp;</span>
              <input type="number" class="create-game-corporations-count" value="30" step="5" min="0" :max="180" v-model="escapeVelocityThreshold" id="escapeThreshold-checkbox">
              <span v-i18n>min</span>
            </label>

            <label for="escapeBonusSeconds-checkbox" v-show="escapeVelocityMode">
              <span v-i18n>Plus</span><span>&nbsp;</span>
              <input type="number" class="create-game-corporations-count" value="2" step="1" min="1" :max="10" v-model="escapeVelocityBonusSeconds" id="escapeBonusSeconds-checkbox">
              <span v-i18n>seconds per action</span>
            </label>

            <label for="escapePeriod-checkbox" v-show="escapeVelocityMode">
              <span v-i18n>Reduce</span><span>&nbsp;</span>
              <input type="number" class="create-game-corporations-count" value="1" min="1" :max="10" v-model="escapeVelocityPenalty" id="escapePeriod-checkbox">
              <span v-i18n>VP every</span><span>&nbsp;</span>
              <input type="number" class="create-game-corporations-count" value="2" min="1" :max="10" v-model="escapeVelocityPeriod" id="escapePeriod-checkbox">
              <span v-i18n>min</span>
            </label>

            <template v-if="expansions.prelude">
              <input type="checkbox" v-model="twoCorpsVariant" id="twoCorps-checkbox">
              <label for="twoCorps-checkbox" title="Always gain the Merger Prelude card (will be given post-draft)">
                <div class="create-game-expansion-icon expansion-icon-prelude"></div>
                <span v-i18n>Merger</span>&nbsp;<a :href="wikiUrls.merger" class="tooltip" v-i18n data-tooltip="Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
              </label>
              <input type="checkbox" v-model="mergerPlus2P" id="mergerPlus2P-checkbox">
              <label for="mergerPlus2P-checkbox" title="Always gain the Merger Prelude card on top of 2 chosen preludes">
                <div class="create-game-expansion-icon expansion-icon-prelude"></div>
                <span v-i18n>Merger+2P</span>&nbsp;<a :href="wikiUrls.merger" class="tooltip" v-i18n data-tooltip="Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </template>
            <input type="checkbox" v-model="undoOption" id="undo-checkbox">
            <label for="undo-checkbox">
              <span v-i18n>Allow undo</span>&nbsp;<a :href="wikiUrls.allowUndo" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>
            <div v-if="undoOption">
              <span v-i18n>Undo is now in best effort support.</span>
              <a href="https://github.com/terraforming-mars/terraforming-mars/discussions/7647" target="_blank">&#9432;</a>
              <br>
              <span v-i18n>No effort will be spent to fix it.</span>
            </div>

            <input type="checkbox" v-model="seededGame" id="seeded-checkbox">
            <label for="seeded-checkbox">
              <span v-i18n>Set Predefined Game</span>&nbsp;<a :href="wikiUrls.setPredefinedGame" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <div v-if="seededGame">
              <input type="text" name="clonedGamedId" v-model="clonedGameId">
            </div>

            <div class="create-game-subsection-label" v-i18n>Filter</div>

            <input type="checkbox" v-model="showCorporationList" id="customCorps-checkbox">
            <label for="customCorps-checkbox">
              <span v-i18n>Custom Corporation list</span>
              <span v-if="customCorporations.length">&nbsp;({{ customCorporations.length }})</span>
            </label>

            <template v-if="expansions.prelude">
              <input type="checkbox" v-model="showPreludesList" id="customPreludes-checkbox">
              <label for="customPreludes-checkbox">
                <span v-i18n>Custom Preludes list</span>
                <span v-if="customPreludes.length">&nbsp;({{ customPreludes.length }})</span>
              </label>
            </template>

            <template v-if="expansions.ceo">
              <input type="checkbox" v-model="showCeosList" id="customCeos-checkbox">
              <label for="customCeos-checkbox">
                <span v-i18n>Custom CEOs list</span>
                <span v-if="customCeos.length">&nbsp;({{ customCeos.length }})</span>
              </label>
            </template>

            <input type="checkbox" v-model="showBannedCards" id="bannedCards-checkbox">
            <label for="bannedCards-checkbox">
              <span v-i18n>Exclude some cards</span>
            </label>

            <input type="checkbox" v-model="showIncludedCards" id="includedCards-checkbox">
            <label for="includedCards-checkbox">
              <span v-i18n>Include some cards</span>
            </label>

            <template v-if="expansions.colonies">
              <input type="checkbox" v-model="showColoniesList" id="customColonies-checkbox">
              <label for="customColonies-checkbox">
                <span v-i18n>Custom Colonies list</span>
                <span v-if="customColonies.length">&nbsp;({{ customColonies.length }})</span>
              </label>
            </template>

            <template v-if="expansions.turmoil">
              <input type="checkbox" v-model="removeNegativeGlobalEventsOption" id="removeNegativeEvent-checkbox">
              <label for="removeNegativeEvent-checkbox">
                <span v-i18n>Remove negative Global Events</span>&nbsp;<a :href="wikiUrls.removeNegativeGlobalEvents" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
              </label>
            </template>

          </div>

          <div class="create-game-page-column" v-if="playersCount > 1">
            <h4 v-i18n>Multiplayer Options</h4>

            <div class="create-game-page-column-row">
              <div>
                <input type="checkbox" name="draftVariant" v-model="draftVariant" id="draft-checkbox">
                <label for="draft-checkbox">
                  <span v-i18n>Draft variant</span>
                </label>
              </div>

              <div>
                <input type="checkbox" name="initialDraft" v-model="initialDraft" id="initialDraft-checkbox">
                <label for="initialDraft-checkbox">
                  <span v-i18n>Initial Draft variant</span>&nbsp;<a :href="wikiUrls.initialDraft" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                </label>
              </div>
            </div>
            <div class="create-game-page-column-row" v-if="initialDraft">
              <div v-if="expansions.prelude">
                <input type="checkbox" name="preludeDraft" v-model="preludeDraftVariant" id="preludeDraft-checkbox">
                <label for="preludeDraft-checkbox">
                  <span v-i18n>Prelude Draft</span>
                </label>
              </div>

              <div v-if="expansions.ceo">
                <input type="checkbox" name="ceosDraft" v-model="ceosDraftVariant" id="ceosDraft-checkbox">
                <label for="ceosDraft-checkbox">
                  <span v-i18n>CEO Draft</span>
                </label>
              </div>
            </div>

            <input type="checkbox" v-model="randomFirstPlayer" id="randomFirstPlayer-checkbox">
            <label for="randomFirstPlayer-checkbox">
              <span v-i18n>Random first player</span>
            </label>

            <input type="checkbox" name="randomMAToggle" id="randomMA-checkbox" :checked="isRandomMAEnabled" @change="randomMAToggle()">
            <label for="randomMA-checkbox">
              <span v-i18n>Random Milestones/Awards</span>&nbsp;<a :href="wikiUrls.randomMilestonesAndAwards" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <!-- Only reachable by importing JSON with randomMA set to MANUAL. -->
            <template v-if="randomMA === RandomMAOptionType.MANUAL">
              <label class="create-game-manual-ma">
                <span v-i18n>Manual Milestones/Awards</span>
              </label>
              <div v-i18n>&#9888;&#xFE0F; Manual milestones and awards are not configurable in the UI yet.</div>
            </template>

            <div class="create-game-page-column-row" v-if="isRandomMAEnabled">
              <div>
                <input type="radio" name="randomMAOption" v-model="randomMA" :value="getRandomMaOptionType('limited')" id="limitedRandomMA-radio">
                <label class="label-randomMAOption" for="limitedRandomMA-radio">
                  <span v-i18n>{{ getRandomMaOptionType('limited') }}</span>
                </label>
              </div>

              <div>
                <input type="radio" name="randomMAOption" v-model="randomMA" :value="getRandomMaOptionType('full')" id="unlimitedRandomMA-radio">
                <label class="label-randomMAOption" for="unlimitedRandomMA-radio">
                  <span v-i18n>{{ getRandomMaOptionType('full') }}</span>
                </label>
              </div>
              <div>
                <input type="checkbox" name="modularMA" v-model="modularMA" id="modularMA-checkbox">
                <label for="modularMA-checkbox">
                  <span v-i18n>Official Random α</span>
                </label>
              </div>
            </div>

            <template v-if="isRandomMAEnabled">
              <input type="checkbox" v-model="includeFanMA" id="fanMA-checkbox">
              <label for="fanMA-checkbox">
                <span v-i18n>Include fan Milestones/Awards</span>
              </label>
            </template>

            <input type="checkbox" v-model="individualTracks" id="individualTracks-checkbox" :disabled="expansions.postludes">
            <label for="individualTracks-checkbox">
              <span v-i18n>Individual global parameter tracks</span>&nbsp;<a :href="wikiUrls.individualTracks" class="tooltip" v-i18n data-tooltip="Each player tracks their own contribution to oxygen, temperature, oceans and cities. Reaching spots on a track gives one-time rewards, and the leader of each track gets a resource every generation and 3 VP at the end. Postludes need the tracks, so they turn them on. Link opens the rules page in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" name="showOtherPlayersVP" v-model="showOtherPlayersVP" id="realTimeVP-checkbox">
            <label for="realTimeVP-checkbox">
              <span v-i18n>Show real-time VP</span>&nbsp;<a :href="wikiUrls.showRealtimeVP" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>

            <input type="checkbox" v-model="fastModeOption" id="fastMode-checkbox">
            <label for="fastMode-checkbox">
              <span v-i18n>Fast mode</span>&nbsp;<a :href="wikiUrls.fastMode" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
            </label>
          </div>

          <div class="create-game-players-cont">
            <div class="create-game-page-column">
              <h4 v-i18n>Players</h4>
            </div>
            <div class="container">
              <div class="columns">
                <template v-for="(newPlayer, index) in getPlayers" :key="index">
                  <div>
                    <div :class="'form-group col6 create-game-player '+getPlayerContainerColorClass(newPlayer.color)">
                      <div>
                        <input class="form-input form-inline create-game-player-name" :placeholder="getPlayerNamePlaceholder(index)" v-model="newPlayer.name">
                      </div>
                      <div class="create-game-page-color-row">
                        <template v-for="color in PLAYER_COLORS" :key="color">
                          <div>
                            <input type="radio" :value="color" :name="'playerColor' + (index + 1)" v-model="newPlayer.color" :id="'radioBox' + color + (index + 1)">
                            <label :for="'radioBox' + color + (index + 1)">
                              <div :class="'create-game-colorbox '+getPlayerCubeColorClass(color)"></div>
                            </label>
                          </div>
                        </template>
                      </div>
                      <div>
                        <!-- <template v-if="beginnerOption"> -->
                        <label v-if="isBeginnerToggleEnabled" class="form-switch form-inline create-game-beginner-option-label">
                          <input type="checkbox" v-model="newPlayer.beginner">
                          <i class="form-icon"></i> <span v-i18n>Beginner?</span>&nbsp;<a :href="wikiUrls.beginnerCorporation" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                        </label>

                        <label class="form-label">
                          <input type="number" class="form-input form-inline player-handicap" value="0" min="0" :max="10" v-model.number="newPlayer.handicap">
                          <i class="form-icon"></i><span v-i18n>TR Boost</span>&nbsp;<a :href="wikiUrls.trBoost" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank">&#9432;</a>
                        </label>
                        <!-- </template> -->

                        <label v-if="playersCount > 1" class="form-switch form-inline create-game-bot-option-label">
                          <input type="checkbox" :checked="newPlayer.botDifficulty !== undefined" @change="setBot(newPlayer, ($event.target as HTMLInputElement).checked)" :id="'bot-checkbox-' + (index + 1)">
                          <i class="form-icon"></i> <span v-i18n>Bot</span>
                        </label>
                        <select v-if="playersCount > 1 && newPlayer.botDifficulty !== undefined" class="form-select form-inline create-game-bot-difficulty" v-model="newPlayer.botDifficulty" :id="'bot-difficulty-' + (index + 1)">
                          <option v-for="difficulty in BOT_DIFFICULTIES" :key="difficulty" :value="difficulty" v-i18n>{{ botDifficultyLabel(difficulty) }}</option>
                        </select>

                        <label class="form-radio form-inline" v-if="!randomFirstPlayer">
                          <input type="radio" name="firstIndex" :value="index + 1" v-model="firstIndex">
                          <i class="form-icon"></i> <span v-i18n>Goes First?</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="create-game-action-row">
        <div class="create-game-action">
          <label>
            <div class="btn btn-primary btn-action btn-lg btn-rounded"><i class="icon icon-upload"></i></div>
            <input style="display: none" type="file" accept=".json" id="settings-file" ref="file" @change="uploadSettings()">
          </label>

          <label>
            <div @click="downloadSettings()" class="btn btn-primary btn-action btn-lg btn-rounded"><i class="icon icon-download"></i></div>
          </label>

          <AppButton class="create-game-action-gap" title="Reset" size="big" @click="resetSettings" />
          <AppButton class="create-game-action-gap" title="Create game" size="big" @click="createGame" :disabled="hasBlockingValidationErrors" />
          <span v-if="hasBlockingValidationErrors" class="create-game-custom-preludes-warning create-game-validation-blocker" @click="showValidationErrors = true">&#9888;&#xFE0E;</span>
          <span v-else-if="hasValidationProblems" class="create-game-validation-warning" @click="showValidationErrors = true">&#9888;&#xFE0F;</span>

          <label class="form-checkbox form-inline create-game-action-gap">
            <input type="checkbox" v-model="rememberSettings" data-test="remember-settings">
            <i class="form-icon"></i> <span v-i18n>Remember</span>
          </label>
        </div>
      </div>
    </div>

    <div class="changelog"><a :href="wikiUrls.changelog" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank"><u v-i18n>Read our changelog to get the latest updates.</u></a></div>
    <div class="discord-invite">
      (<span v-i18n>Looking for people to play with</span>? <a :href="constants.DISCORD_INVITE" class="tooltip" v-i18n data-tooltip="Link opens in a new tab/window" target="_blank"><u v-i18n>Join us on Discord</u></a>.)
    </div>

    <CorporationsFilter
      ref="corporationsFilter"
      v-show="showCorporationList"
      v-if="showCorporationList"
      @corporation-list-changed="updateCustomCorporations"
      :expansions="expansions"
      :selected="customCorporations"
      @close="showCorporationList = false"
    />

    <PreludesFilter
      ref="preludesFilter"
      v-show="showPreludesList"
      v-if="showPreludesList"
      @prelude-list-changed="updateCustomPreludes"
      :expansions="expansions"
      :selected="customPreludes"
      @close="showPreludesList = false"
    />

    <ColoniesFilter
      ref="coloniesFilter"
      v-show="showColoniesList"
      v-if="showColoniesList"
      @colonies-list-changed="updateCustomColonies"
      :expansions="expansions"
      :selected="customColonies"
      @close="showColoniesList = false"
    />

    <CeosFilter
      ref="ceosFilter"
      v-show="showCeosList"
      v-if="showCeosList"
      @ceo-list-changed="updateCustomCeos"
      :expansions="expansions"
      :selected="customCeos"
      @close="showCeosList = false"
    />

    <div class="create-game--block" v-if="showBannedCards">
      <CardsFilter
        ref="cardsFilter"
        @cards-list-changed="updateBannedCards"
        :title="'Cards to exclude from the game'"
        :hint="'Start typing the card name to exclude'"
      />
    </div>

    <div class="create-game--block" v-if="showIncludedCards">
      <CardsFilter
        ref="cardsFilter2"
        @cards-list-changed="updateIncludedCards"
        :title="'Cards to include in the game'"
        :hint="'Start typing the card name to include'"
      />
    </div>
    <PreferencesIcon />
    <ValidationErrorsPopup v-if="showValidationErrors" :errors="validationErrors" @close="showValidationErrors = false" />
  </div>
</template>

<script lang="ts">
import * as constants from '@/common/constants';

import {defineComponent, nextTick} from 'vue';
import {Color, PLAYER_COLORS} from '@/common/Color';
import {CardName} from '@/common/cards/CardName';
import CeosFilter from '@/client/components/create/CeosFilter.vue';
import BoardSelector from '@/client/components/create/BoardSelector.vue';
import CorporationsFilter from '@/client/components/create/CorporationsFilter.vue';
import PreludesFilter from '@/client/components/create/PreludesFilter.vue';
import {translateText, translateTextWithParams} from '@/client/directives/i18n';
import ColoniesFilter from '@/client/components/create/ColoniesFilter.vue';
import {ColonyName} from '@/common/colonies/ColonyName';
import CardsFilter from '@/client/components/create/CardsFilter.vue';
import AppButton from '@/client/components/common/AppButton.vue';
import {playerColorClass} from '@/common/utils/utils';
import {RandomMAOptionType} from '@/common/ma/RandomMAOptionType';
import {GameId, JSONObject} from '@/common/Types';
import {BoardName} from '@/common/boards/BoardName';
import {AgendaStyle} from '@/common/turmoil/Types';
import PreferencesIcon from '@/client/components/PreferencesIcon.vue';
import {getCard} from '@/client/cards/ClientCardManifest';
import {BOT_DIFFICULTIES, BotDifficulty, NewGameConfig, NewPlayerModel} from '@/common/game/NewGameConfig';
import {vueRoot} from '@/client/components/vueRoot';
import {CreateGameModel} from './CreateGameModel';
import {EPIC_CORPORATIONS_NEEDS, Expansion} from '@/common/cards/GameModule';
import {paths} from '@/common/app/paths';
import {JSONProcessor} from './JSONProcessor';
import {defaultCreateGameModel} from './defaultCreateGameModel';
import {createGameSettingsStorage} from './createGameSettingsStorage';
import {getColony} from '@/client/colonies/ClientColonyManifest';
import {RULEBOOK_URLS, WIKI_URLS} from '@/client/utils/WikiLinks';
import {setDocumentTitle} from '@/client/utils/documentTitle';
import {sanitizeEscapeVelocityOptions} from '@/common/game/escapeVelocity';
import {validateNewGameConfig, validationDetails, ValidationErrors} from '@/common/game/validateNewGameConfig';
import RecommendedSetups from '@/client/components/create/RecommendedSetups.vue';
import {applySetup, matchingSetup, RecommendedSetup, SetupTarget} from '@/client/components/create/recommendedSetups';
import ValidationErrorsPopup from './ValidationErrorsPopup.vue';
import {getPreferences, PreferencesManager} from '@/client/utils/PreferencesManager';

type Refs = {
  file: HTMLInputElement;
  cardsFilter: InstanceType<typeof CardsFilter>;
  cardsFilter2: InstanceType<typeof CardsFilter>;
};

type FormModel = {
  showValidationErrors: boolean;
  preludeToggled: boolean;
  uploading: boolean;
  previousViewport: string;
  /** How many rows the expansions list takes before it goes on in another column. */
  expansionRows: number;
  fanColumns: number;
};

/** The height of one expansion button, including its margins. */
const EXPANSION_BUTTON_HEIGHT = 68;
/** The list always gets at least this many rows, so a short window does not spread it very wide. */
const MIN_EXPANSION_ROWS = 6;
// The fan-made expansions in the Expansions list, which their "All" ticks and unticks.
// (Industries, Postludes and High Orbit live in the Options column.)
const FAN_EXPANSIONS: ReadonlyArray<Expansion> = [
  'epic', 'ares', 'community', 'moon', 'pathfinders', 'ceo', 'starwars', 'underworld', 'deltaProject', 'betterments',
  'robantilles', 'solaris', 'idesofmars', 'nuclear', 'venusphase2', 'eternity', 'mercury', 'frenchopen',
];
/** Enough rows for every expansion, so the list is one column. */
const SINGLE_COLUMN = 100;
/** Expansions wrap onto more columns only on screens wide enough for the columns side by side (see create_game_form.less). */
const WIDE_SCREEN = 1024;

export default defineComponent({
  name: 'CreateGameForm',
  data(): CreateGameModel & FormModel {
    return {
      ...defaultCreateGameModel(),
      showValidationErrors: false,
      preludeToggled: false,
      uploading: false,
      previousViewport: '',
      expansionRows: SINGLE_COLUMN,
      fanColumns: 1,
    };
  },
  components: {
    AppButton,
    CardsFilter,
    CeosFilter,
    ColoniesFilter,
    BoardSelector,
    CorporationsFilter,
    PreludesFilter,
    PreferencesIcon,
    ValidationErrorsPopup,
    RecommendedSetups,
  },
  watch: {
    // Merger and Merger+2P are alternatives.
    twoCorpsVariant(value: boolean) {
      if (value) {
        this.mergerPlus2P = false;
      }
    },
    mergerPlus2P(value: boolean) {
      if (value) {
        this.twoCorpsVariant = false;
      }
    },
    allOfficialExpansions(value: boolean) {
      this.expansions.corpera = value;
      this.expansions.prelude = value;
      this.expansions.venus = value;
      this.expansions.colonies = value;
      this.expansions.turmoil = value;
      this.expansions.prelude2 = value;
      this.expansions.promo = value;
      this.solarPhaseOption = value;
    },
    'expansions.venus': function(value: boolean) {
      this.solarPhaseOption = value;
      // Venus Phase 2 needs Venus Next.
      if (value === false) {
        this.expansions.venusphase2 = false;
      }
    },
    'expansions.venusphase2': function(value: boolean) {
      if (value === true) {
        this.expansions.venus = true;
        this.altVenusBoard = false;
      }
    },
    'expansions.turmoil': function(value: boolean) {
      if (value === false) {
        this.politicalAgendasExtension = 'Standard';
        this.gigaTurmoil = false;
        this.crises = false;
        // Mercury vs Mars needs Turmoil.
        this.expansions.mercury = false;
      }
    },
    'expansions.colonies': function(value: boolean) {
      // Mercury vs Mars needs Colonies.
      if (value === false) {
        this.expansions.mercury = false;
        this.coloniesTradeFleetProject = false;
      }
    },
    'expansions.epic': function(value: boolean) {
      // Epic Corporations: tick the expansions its corporations rely on. Unticking one of them later
      // leaves Epic Corporations ticked; the server just leaves out the corporations that need it.
      if (value === true && this.uploading === false) {
        for (const module of EPIC_CORPORATIONS_NEEDS) {
          this.expansions[module] = true;
        }
      }
    },
    'expansions.mercury': function(value: boolean) {
      // Mercury vs Mars needs Colonies and Turmoil.
      if (value === true) {
        this.expansions.colonies = true;
        this.expansions.turmoil = true;
      }
    },
    gigaTurmoil(value: boolean) {
      // Giga Turmoil comes with its own agendas, picked by the chairman.
      if (value === true) {
        this.politicalAgendasExtension = 'Chairman';
      }
    },
    initialDraft(value: boolean) {
      if (value === true && this.preludeDraftVariant === undefined) {
        this.preludeDraftVariant = true;
      }
      if (value === true && this.ceosDraftVariant === undefined) {
        this.ceosDraftVariant = true;
      }
    },
    'expansions.prelude': function(value: boolean) {
      if (value === true && this.preludeDraftVariant === undefined) {
        this.preludeDraftVariant = true;
      }
    },
    'expansions.prelude2': function(value: boolean) {
      if (value === true && this.preludeToggled === false && this.uploading === false) {
        this.expansions.prelude = true;
        this.preludeToggled = true;
      }
    },
    boards(value: Array<BoardName>) {
      // The GIGA board prints the individual tracks, the industry track and a postlude for each funded
      // award, so picking it ticks those modules (they can be unticked again).
      if (value.length === 1 && value[0] === BoardName.GIGA && this.uploading === false) {
        this.individualTracks = true;
        this.expansions.industries = true;
        this.expansions.postludes = true;
      }
    },
    'expansions.postludes': function(value: boolean) {
      // Postludes are gained from the individual tracks, so the tracks come with them.
      if (value === true) {
        this.individualTracks = true;
      }
    },
    'expansions.deltaProject': function(value: boolean) {
      if (value === true && this.preludeToggled === false && this.uploading === false) {
        this.expansions.prelude = true;
        this.preludeToggled = true;
      }
    },
    playersCount(value: number) {
      if (value === 1) {
        this.expansions.corpera = true;
      }
    },
  },
  mounted() {
    setDocumentTitle('Create New Game');
    this.restoreLastSettings();

    // Set the viewport width to width=device-width on the create game form so mobile browsers use their actual CSS viewport width.
    // The current global viewport is width=1260, which prevents the create game form from using the device width on phones.
    // This is a temporary solution in order to make this edit scoped to the create game form.
    // TODO: Once responsiveness covers the whole project, this code should be removed and the tag in index.html should be updated directly.
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport !== null) {
      this.previousViewport = viewport.getAttribute('content') ?? '';
      viewport.setAttribute(
        'content',
        'width=device-width, initial-scale=1, viewport-fit=cover',
      );
    }
    window.addEventListener('resize', this.updateExpansionRows);
    this.updateExpansionRows();
  },
  updated() {
    // Turning on an expansion can show more choices (Extreme, Giga Turmoil, ...).
    this.updateExpansionRows();
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.updateExpansionRows);
    document
      .querySelector('meta[name="viewport"]')
      ?.setAttribute('content', this.previousViewport);
  },
  computed: {
    /** The recommended setup the form matches exactly, if any, to highlight it. */
    activeSetupId(): string | undefined {
      return matchingSetup(this as unknown as SetupTarget)?.id;
    },
    // Ticks or unticks every fan-made expansion in the Expansions list, like "All" does for the official ones.
    allFanExpansions: {
      get(): boolean {
        return FAN_EXPANSIONS.every((module) => this.expansions[module]);
      },
      set(value: boolean) {
        for (const module of FAN_EXPANSIONS) {
          this.expansions[module] = value;
        }
      },
    },
    rememberSettings: {
      get(): boolean {
        return getPreferences().remember_create_game_settings;
      },
      set(value: boolean) {
        PreferencesManager.INSTANCE.set('remember_create_game_settings', value);
      },
    },
    wikiUrls(): typeof RULEBOOK_URLS & typeof WIKI_URLS {
      return {...RULEBOOK_URLS, ...WIKI_URLS};
    },
    /**
     * The game settings, as they'd be sent to the server.
     *
     * serializeSettings finishes the players and the escape velocity values, and checks the cloned game.
     */
    newGameConfig(): NewGameConfig {
      return {
        players: this.players.slice(0, this.playersCount),
        expansions: this.expansions,
        draftVariant: this.draftVariant,
        showOtherPlayersVP: this.showOtherPlayersVP,
        customCorporationsList: this.customCorporations,
        customColoniesList: this.customColonies,
        customCeos: this.customCeos,
        customMA: this.customMA,
        customPreludes: this.customPreludes,
        bannedCards: this.bannedCards,
        includedCards: this.includedCards,
        boards: this.boards,
        seed: this.seed,
        solarPhaseOption: this.solarPhaseOption,
        aresExtremeVariant: this.aresExtremeVariant,
        politicalAgendasExtension: this.politicalAgendasExtension,
        gigaTurmoil: this.gigaTurmoil,
        crises: this.crises,
        extraOceans: this.extraOceans,
        heatAtMaxTemperature: this.heatAtMaxTemperature,
        passOrder: this.passOrder,
        epicGlaciers: this.epicGlaciers,
        domesWilderness: this.domesWilderness,
        individualTracks: this.individualTracks,
        undoOption: this.undoOption,
        showTimers: this.showTimers,
        fastModeOption: this.fastModeOption,
        removeNegativeGlobalEventsOption: this.removeNegativeGlobalEventsOption,
        includeFanMA: this.includeFanMA,
        modularMA: this.modularMA,
        startingCorporations: this.startingCorporations,
        soloTR: this.soloTR,
        clonedGamedId: this.seededGame ? this.clonedGameId : undefined,
        initialDraft: this.initialDraft,
        preludeDraftVariant: this.preludeDraftVariant ?? false,
        ceosDraftVariant: this.ceosDraftVariant ?? false,
        randomMA: this.randomMA,
        shuffleMapOption: this.shuffleMapOption,
        randomFirstPlayer: this.randomFirstPlayer,
        // Always required in this fork when the expansion is in play (the server enforces it too).
        requiresVenusTrackCompletion: this.expansions.venus,
        requiresMoonTrackCompletion: this.expansions.moon,
        moonStandardProjectVariant: this.moonStandardProjectVariant,
        moonStandardProjectVariant1: this.moonStandardProjectVariant1,
        coloniesTradeFleetProject: this.expansions.colonies && this.coloniesTradeFleetProject,
        altVenusBoard: this.altVenusBoard,
        altContaminationTrack: this.altContaminationTrack,
        // Not sanitized, so validation can catch negative values.
        escapeVelocity: this.escapeVelocityMode ? {
          thresholdMinutes: this.escapeVelocityThreshold,
          bonusSectionsPerAction: this.escapeVelocityBonusSeconds,
          penaltyPeriodMinutes: this.escapeVelocityPeriod,
          penaltyVPPerPeriod: this.escapeVelocityPenalty,
        } : undefined,
        twoCorpsVariant: this.twoCorpsVariant || this.mergerPlus2P,
        mergerPlus2P: this.mergerPlus2P,
        startingCeos: this.startingCeos,
        startingPreludes: this.startingPreludes,
      };
    },
    validationErrors(): ValidationErrors {
      return validateNewGameConfig(this.newGameConfig, {
        getCardCompatibility: (name) => getCard(name)?.compatibility ?? [],
        getColonyExpansion: (name) => {
          return getColony(name)?.expansion;
        },
      });
    },
    hasValidationProblems(): boolean {
      return Object.values(this.validationErrors).some((value) => Array.isArray(value) ? value.length > 0 : Boolean(value));
    },
    hasBlockingValidationErrors(): boolean {
      return (Object.keys(validationDetails) as Array<keyof ValidationErrors>).some((key) => {
        const value = this.validationErrors[key];
        return validationDetails[key].blocking && (Array.isArray(value) ? value.length > 0 : Boolean(value));
      });
    },
    typedRefs(): Refs {
      return this.$refs as Refs;
    },
    RandomMAOptionType(): typeof RandomMAOptionType {
      return RandomMAOptionType;
    },
    constants(): typeof constants {
      return constants;
    },
    BOT_DIFFICULTIES(): typeof BOT_DIFFICULTIES {
      return BOT_DIFFICULTIES;
    },
    PLAYER_COLORS(): typeof PLAYER_COLORS {
      return PLAYER_COLORS;
    },
    getPlayers(): Array<NewPlayerModel> {
      return this.players.slice(0, this.playersCount);
    },
    isRandomMAEnabled(): boolean {
      return this.randomMA === RandomMAOptionType.LIMITED || this.randomMA === RandomMAOptionType.UNLIMITED;
    },
    isPoliticalAgendasExtensionEnabled(): Boolean {
      return this.politicalAgendasExtension !== 'Standard';
    },
    isBeginnerToggleEnabled(): Boolean {
      return !(this.initialDraft || this.expansions.prelude || this.expansions.venus || this.expansions.colonies || this.expansions.turmoil);
    },
  },
  methods: {
    /** Ticks a recommended setup's expansions and options. Run twice: some watchers (Venus, Turmoil, boards) adjust options. */
    applyRecommendedSetup(setup: RecommendedSetup) {
      applySetup(setup, this as unknown as SetupTarget);
      this.$nextTick(() => applySetup(setup, this as unknown as SetupTarget));
    },
    /**
     * Fits the expansions in the scrolling options panel. The official ones fill the first column; the fan-made ones
     * start the next column and take as many rows as there is room for, then go on in another column. They only take
     * as many columns as fit next to the other option columns, so those stay on screen.
     * Narrow screens scroll the whole page instead, so the list stays in one column there (see create_game_form.less).
     */
    updateExpansionRows() {
      const grid = this.$refs.expansionsGrid as HTMLElement | undefined;
      const official = this.$refs.officialExpansions as HTMLElement | undefined;
      const panel = grid?.closest('.create-game-options') ?? undefined;
      const column = grid?.parentElement ?? undefined;
      const container = column?.parentElement ?? undefined;
      if (grid === undefined || official === undefined || panel === undefined || column === undefined || container === undefined) {
        return;
      }
      let rows = SINGLE_COLUMN;
      if (window.innerWidth >= WIDE_SCREEN) {
        // Rows start under the headings.
        const heading = grid.querySelector('.create-game-fan-heading');
        const top = heading?.getBoundingClientRect().bottom ?? grid.getBoundingClientRect().top;
        const room = panel.getBoundingClientRect().bottom - top - panel.scrollTop;
        const fitRows = Math.floor(room / EXPANSION_BUTTON_HEIGHT);
        const countItems = (parent: HTMLElement) => Array.from(parent.children).filter((child) => child.tagName !== 'INPUT').length;
        // The official column spans every row, so there are always enough rows for it.
        const officialRows = countItems(official);
        // The fan-made buttons, without the two headings and the official column.
        const fanItems = countItems(grid) - 3;

        // Every column is as wide as the widest button.
        const button = grid.querySelector('label');
        const columnWidth = (button?.offsetWidth ?? 0) + 8;
        let otherColumns = 0;
        for (const sibling of Array.from(container.children)) {
          if (sibling !== column && sibling.classList.contains('create-game-page-column')) {
            otherColumns += (sibling as HTMLElement).offsetWidth;
          }
        }
        const padding = column.offsetWidth - grid.offsetWidth;
        const maxColumns = columnWidth > 0 ? Math.floor((container.clientWidth - otherColumns - padding) / columnWidth) : 2;
        const fanColumns = Math.max(1, maxColumns - 1);
        rows = Math.max(MIN_EXPANSION_ROWS, officialRows, fitRows, Math.ceil(fanItems / fanColumns));
        this.fanColumns = Math.max(1, Math.ceil(fanItems / rows));
      }
      if (rows !== this.expansionRows) {
        this.expansionRows = rows;
      }
    },
    restoreLastSettings() {
      if (!this.rememberSettings) {
        return;
      }
      const settings = createGameSettingsStorage.load();
      if (settings === undefined) {
        return;
      }
      try {
        const processor = this.applySettings(settings);
        if (processor.warnings.length > 0) {
          this.showSettingsLoadResult('Restore settings', processor);
        }
      } catch (e) {
        console.warn('Could not restore create game settings:', e);
        vueRoot(this).showAlert('Restore settings', 'Error restoring settings ' + e);
      }
    },
    applySettings(json: JSONObject): JSONProcessor {
      const component: CreateGameModel = this;
      const refs = this.typedRefs;
      const processor = new JSONProcessor(component);
      this.uploading = true;
      try {
        processor.applyJSON(json);
      } catch (e) {
        this.uploading = false;
        throw e;
      }
      nextTick(() => {
        try {
          if (component.showBannedCards && refs.cardsFilter) {
            refs.cardsFilter.selected = processor.bannedCards;
          }
          if (component.showIncludedCards && refs.cardsFilter2) {
            refs.cardsFilter2.selected = processor.includedCards;
          }
          if (!component.seededGame) {
            component.seed = Math.random();
          }
          component.solarPhaseOption = Boolean(processor.solarPhaseOption);
        } finally {
          this.uploading = false;
        }
      });
      return processor;
    },
    showSettingsLoadResult(title: string, processor: JSONProcessor) {
      const root = vueRoot(this);
      if (processor.warnings.length > 0) {
        root.showAlert(title, 'Settings loaded with these warnings: \n' + processor.warnings.join('\n'));
      } else {
        root.showAlert(title, 'Settings loaded.');
      }
    },
    resetSettings() {
      createGameSettingsStorage.clear();
      Object.assign(this, defaultCreateGameModel(), {
        preludeToggled: false,
        uploading: false,
      });
      nextTick(() => {
        const refs = this.typedRefs;
        if (refs.cardsFilter) {
          refs.cardsFilter.selected = [];
        }
        if (refs.cardsFilter2) {
          refs.cardsFilter2.selected = [];
        }
      });
    },
    async downloadSettings() {
      const newGameConfig = await this.serializeSettings();

      if (newGameConfig) {
        const a = document.createElement('a');
        const blob = new Blob([JSON.stringify(newGameConfig, undefined, 2)], {'type': 'application/json'});
        a.href = window.URL.createObjectURL(blob);
        a.download = 'tm_settings.json';
        a.click();
      }
    },
    uploadSettings() {
      const refs = this.typedRefs;
      const file = refs.file.files !== null ? refs.file.files[0] : undefined;
      const reader = new FileReader();

      reader.addEventListener('load', () => {
        try {
          const readerResults = reader.result;
          if (typeof(readerResults) === 'string') {
            const processor = this.applySettings(JSON.parse(readerResults));
            this.showSettingsLoadResult('Upload settings', processor);
          }
        } catch (e) {
          const root = vueRoot(this);
          root.showAlert('Upload settings', 'Error loading settings ' + e);
        }
      }, false);
      if (file) {
        if (/\.json$/i.test(file.name)) {
          reader.readAsText(file);
        }
      }
    },
    setBot(player: NewPlayerModel, isBot: boolean) {
      player.botDifficulty = isBot ? 'easy' : undefined;
    },
    botDifficultyLabel(difficulty: BotDifficulty): string {
      switch (difficulty) {
      case 'easy': return 'Easy';
      case 'medium': return 'Medium';
      }
    },
    getPlayerNamePlaceholder(index: number): string {
      return translateTextWithParams('Player ${0} name', [String(index + 1)]);
    },
    updateCustomCorporations(customCorporations: Array<CardName>) {
      this.customCorporations = customCorporations;
    },
    updateCustomPreludes(customPreludes: Array<CardName>) {
      this.customPreludes = customPreludes;
    },
    updateBannedCards(bannedCards: Array<CardName>) {
      this.bannedCards = bannedCards;
    },
    updateIncludedCards(includedCards: Array<CardName>) {
      this.includedCards = includedCards;
    },
    updateCustomColonies(customColonies: Array<ColonyName>) {
      this.customColonies = customColonies;
    },
    updateCustomCeos(customCeos: Array<CardName>) {
      this.customCeos = customCeos;
    },
    randomMAToggle() {
      if (this.isRandomMAEnabled) {
        this.randomMA = RandomMAOptionType.NONE;
      } else {
        this.randomMA = RandomMAOptionType.LIMITED;
      }
      // customMA is only valid with MANUAL, which this toggle always leaves.
      this.customMA = undefined;
    },
    getRandomMaOptionType(type: 'limited' | 'full'): RandomMAOptionType {
      if (type === 'limited') {
        return RandomMAOptionType.LIMITED;
      } else if (type === 'full') {
        return RandomMAOptionType.UNLIMITED;
      } else {
        return RandomMAOptionType.NONE;
      }
    },
    politicalAgendasExtensionToggle() {
      if (this.politicalAgendasExtension === 'Standard') {
        this.politicalAgendasExtension = 'Random';
      } else {
        this.politicalAgendasExtension = 'Standard';
      }
    },
    getPoliticalAgendasExtensionAgendaStyle(type: 'random' | 'chairman'): AgendaStyle {
      if (type === 'random') {
        return 'Random';
      } else if (type === 'chairman') {
        return 'Chairman';
      } else {
        console.warn('AgendaStyle not found');
        return 'Standard';
      }
    },
    getPlayersCountText(count: number): string {
      if (count === 1) {
        return translateText('Solo');
      }
      return count.toString();
    },
    deselectVenusCompletion() {
      if (this.expansions.venus === false) {
        this.requiresVenusTrackCompletion = false;
      }
    },
    deselectMoonCompletion() {
      if (this.expansions.moon === false) {
        this.requiresMoonTrackCompletion = false;
        this.moonStandardProjectVariant = false;
        this.moonStandardProjectVariant1 = false;
      }
    },
    getPlayerCubeColorClass(color: Color): string {
      return playerColorClass(color, 'bg');
    },
    getPlayerContainerColorClass(color: Color): string {
      return playerColorClass(color, 'bg_transparent');
    },
    async serializeSettings(): Promise<NewGameConfig | undefined> {
      let players = this.players.slice(0, this.playersCount);

      if (this.randomFirstPlayer) {
        // Shuffle players array to assign each player a random seat around the table
        players = players.map((a) => ({sort: Math.random(), value: a}))
          .sort((a, b) => a.sort - b.sort)
          .map((a) => a.value);
        this.firstIndex = Math.floor(this.seed * this.playersCount) + 1;
      }

      // Auto assign an available color if there are duplicates
      const uniqueColors = new Set(players.map((player) => player.color));
      if (uniqueColors.size !== players.length) {
        const usedColors: Set<Color> = new Set();
        // This filter retains the default player color order.
        const unusedColors = PLAYER_COLORS.filter((c) => !uniqueColors.has(c));
        for (const player of players) {
          const color = player.color;
          if (usedColors.has(color)) {
            // Pulling off the front of the list also helps retain the default player color order.
            player.color = unusedColors.shift() as Color;
            usedColors.add(color);
          } else {
            usedColors.add(color);
          }
        }
      }

      // Set player name automatically if not entered
      const isSoloMode = this.playersCount === 1;

      this.players.forEach((player) => {
        if (player.name === '') {
          if (isSoloMode) {
            player.name = this.$t('You');
          } else {
            const defaultPlayerName = this.$t(player.color.charAt(0).toUpperCase() + player.color.slice(1));
            player.name = player.botDifficulty === undefined ? defaultPlayerName : `${defaultPlayerName} (${this.$t('Bot')})`;
          }
        }
      });

      players.map((player: any) => {
        player.first = (this.firstIndex === player.index);
        return player;
      });

      let clonedGamedId: undefined | GameId = undefined;

      // Clone game checks
      if (this.clonedGameId !== undefined && this.seededGame) {
        const gameData = await fetch(paths.API_CLONEABLEGAME + '?id=' + this.clonedGameId)
          .then((response) => {
            if (response.ok) {
              return response.json();
            }
            if (response.status === 404) {
              return undefined;
            }
            return response.text().then((res) => new Error(res));
          });
        if (gameData === undefined) {
          alert(this.$t('Game id ' + this.clonedGameId + ' not found'));
          return undefined;
        }
        if (gameData instanceof Error) {
          alert(this.$t('Error looking for predefined game ' + gameData.message));
          return undefined;
        }
        clonedGamedId = this.clonedGameId;
        if (gameData.playerCount !== players.length) {
          alert(this.$t('Player count mismatch'));
          this.playersCount = gameData.playerCount;
          return undefined;
        }
      } else if (!this.seededGame) {
        clonedGamedId = undefined;
      }

      const config = this.newGameConfig;
      return {
        ...config,
        players,
        clonedGamedId,
        escapeVelocity: config.escapeVelocity === undefined ? undefined : sanitizeEscapeVelocityOptions(config.escapeVelocity),
      };
    },
    async createGame() {
      if (this.hasBlockingValidationErrors) {
        return;
      }
      const newGameConfig = await this.serializeSettings();

      if (newGameConfig === undefined) {
        return;
      }
      if (this.rememberSettings) {
        createGameSettingsStorage.save(newGameConfig);
      }
      const onSuccess = (json: any) => {
        if (json.players.length === 1) {
          window.location.href = 'player?id=' + json.players[0].id;
          return;
        } else {
          window.history.replaceState(json, `${constants.APP_NAME} - Game`, 'game?id=' + json.id);
          vueRoot(this).game = json;
          vueRoot(this).screen = 'game-home';
        }
      };

      fetch(paths.API_CREATEGAME, {'method': 'POST', 'body': JSON.stringify(newGameConfig), 'headers': {'Content-Type': 'application/json'}})
        .then((response) => response.text())
        .then((text) => {
          try {
            const json = JSON.parse(text);
            onSuccess(json);
          } catch (err) {
            throw new Error(text);
          }
        })
        .catch((error: Error) => {
          alert(error.message);
        });
    },
  },
});

</script>
