import {TileType} from '../../common/TileType';
import {getMilestoneAwardLimits} from '../../common/ma/MilestoneAwardLimits';
import {EpicHooks} from '../cards/epic/EpicHooks';
import {Postludes} from '../postludes/Postludes';
import {Phase} from '../../common/Phase';
import {IPlayer} from '../IPlayer';
import {Board} from '../boards/Board';
import {MoonExpansion} from '../moon/MoonExpansion';
import {VenusPhase2Expansion} from '../venus2/VenusPhase2Expansion';
import {PathfindersExpansion} from '../pathfinders/PathfindersExpansion';
import {DeltaProjectExpansion} from '../delta/DeltaProjectExpansion';
import {IndividualTracks} from '../individualTracks/IndividualTracks';
import {Mercury} from '../mercury/Mercury';
import {VictoryPointsBreakdownBuilder} from './VictoryPointsBreakdownBuilder';
import {FundedAward} from '../awards/FundedAward';
import {AwardScorer} from '../awards/AwardScorer';
import {CardName} from '../../common/cards/CardName';
import {DomesWilderness} from '../domesWilderness/DomesWilderness';

export function calculateVictoryPoints(player: IPlayer) {
  const builder = new VictoryPointsBreakdownBuilder();

  // Victory points from cards
  let playerOwnsVermin = false; // For Vermin
  let negativeVP = 0; // For Underworld.
  for (const playedCard of player.tableau) {
    if (playedCard.victoryPoints !== undefined) {
      let vp = playedCard.getVictoryPoints(player);
      // Public Relations (Ides of Mars): negative VP cards don't count.
      if (vp < 0 && player.tableau.has(CardName.PUBLIC_RELATIONS)) {
        vp = 0;
      }
      builder.setVictoryPoints('victoryPoints', vp, playedCard.name);
      if (vp < 0) {
        negativeVP += vp;
      }
    }
    playerOwnsVermin ||= playedCard.name === CardName.VERMIN;
  }

  // Apply the Vermin penalty to other players. Vermin owner is penalized by the card itself.
  if (player.game.verminInEffect && playerOwnsVermin === false) {
    const cities = DomesWilderness.countCities(player.game.board.getCities(player));
    builder.setVictoryPoints('victoryPoints', cities * -1, CardName.VERMIN);
    negativeVP -= cities;
  }

  // Victory points from TR
  builder.setVictoryPoints('terraformRating', player.terraformRating);

  // Victory points from awards
  giveAwards(player, builder);

  // Victory points from milestones
  const milestoneLimit = getMilestoneAwardLimits(player.game.gameOptions.boardName).maxMilestones;
  player.game.claimedMilestones.forEach((milestone, index) => {
    if (milestone.player !== undefined && milestone.player.id === player.id) {
      // Epic Corporations: Achievement Unlocked's extra and shared claims are worth 2 VP.
      const vp = EpicHooks.milestoneVictoryPoints(player, index, milestoneLimit);
      builder.setVictoryPoints('milestones', vp, 'Claimed ${0} milestone', [milestone.milestone.name]);
    }
  });

  // Victory points from board
  const oceansScore = player.game.board.citiesScoreAdjacentOceans;
  player.game.board.spaces.forEach((space) => {
    // Victory points for greenery tiles
    if (Board.isGreenerySpace(space) && Board.spaceOwnedBy(space, player)) {
      builder.setVictoryPoints('greenery', 1);
    }

    // Giga Turmoil: a Spome town tile is worth 1 VP.
    if (space.tile?.tileType === TileType.TOWN && Board.spaceOwnedBy(space, player)) {
      builder.setVictoryPoints('victoryPoints', 1, 'Town tile');
    }

    // Victory points for greenery tiles adjacent to cities
    if (Board.isCitySpace(space) && Board.spaceOwnedBy(space, player)) {
      // Mercury vs Mars' Shared City scores, for each of its owners, only the greeneries that aren't their own.
      const shared = space.tile?.card === CardName.SHARED_CITY;
      const adjacent = player.game.board.getAdjacentSpaces(space);
      for (const adj of adjacent) {
        if (Board.isGreenerySpace(adj) && !(shared && Board.spaceOwnedBy(adj, player))) {
          builder.setVictoryPoints('city', 1);
        }
        // Legacy of Mars, Proxima: cities also score their adjacent oceans.
        if (oceansScore && Board.isOceanSpace(adj)) {
          builder.setVictoryPoints('city', 1);
        }
      }
    }
  });

  // Turmoil Victory Points
  const includeTurmoilVP = player.game.gameIsOver() || player.game.phase === Phase.END;
  if (player.game.turmoil && includeTurmoilVP) {
    builder.setVictoryPoints('victoryPoints', player.game.turmoil.getVictoryPoints(player), 'Turmoil Points');
  }

  const coloniesVP = player.colonies.getVictoryPoints();
  if (coloniesVP > 0) {
    builder.setVictoryPoints('victoryPoints', coloniesVP, 'Colony VP');
  }
  MoonExpansion.calculateVictoryPoints(player, builder);
  VenusPhase2Expansion.calculateVictoryPoints(player, builder);
  PathfindersExpansion.calculateVictoryPoints(player, builder);
  DeltaProjectExpansion.calculateVictoryPoints(player, builder);
  IndividualTracks.calculateVictoryPoints(player, builder);
  Mercury.calculateVictoryPoints(player, builder);
  Postludes.calculateVictoryPoints(player, builder);

  // Underworld Score Bribing
  if (player.game.gameOptions.expansions.underworld === true) {
    const bribe = Math.min(Math.abs(negativeVP), player.underworldData.corruption);
    builder.setVictoryPoints('victoryPoints', bribe, 'Underworld Corruption Bribe');
  }

  const vpPenalty = escapeVelocityPenalty(player);
  if (vpPenalty > 0) {
    builder.setVictoryPoints('escapeVelocity', -vpPenalty);
  }

  return builder.build();
}

/** Returns the VP `player` loses to Escape Velocity so far, 0 when the game doesn't use it. */
export function escapeVelocityPenalty(player: IPlayer): number {
  const options = player.game.gameOptions.escapeVelocity;
  if (options === undefined) {
    return 0;
  }
  const elapsedTimeMinutes = player.timer.getElapsedTimeInMinutes();
  const bonusActionMinutes = player.actionsTakenThisGame * (options.bonusSectionsPerAction / 60);
  const overageMin = elapsedTimeMinutes - bonusActionMinutes - options.thresholdMinutes;
  if (overageMin <= 0) {
    return 0;
  }
  return options.penaltyVPPerPeriod * Math.floor(overageMin / options.penaltyPeriodMinutes);
}

function maybeSetVP(thisPlayer: IPlayer, awardWinner: IPlayer, fundedAward: FundedAward, vps: number, place: '1st' | '2nd', builder: VictoryPointsBreakdownBuilder) {
  if (thisPlayer.id === awardWinner.id) {
    builder.setVictoryPoints(
      'awards',
      vps,
      '${0} place for ${1} award (funded by ${2})',
      [place, fundedAward.award.name, fundedAward.player.name],
    );
  }
}

function giveAwards(player: IPlayer, builder: VictoryPointsBreakdownBuilder) {
  // Awards are disabled for 1 player games
  if (player.game.isSoloMode()) {
    return;
  }

  player.game.fundedAwards.forEach((fundedAward) => {
    const award = fundedAward.award;
    const scorer = new AwardScorer(player.game, award);
    // Epic Corporations: Cosmos Casinos' free award scores double.
    const multiplier = EpicHooks.awardMultiplier(player.game, award.name);
    const players: Array<IPlayer> = player.game.players.slice();
    players.sort((p1, p2) => scorer.get(p2) - scorer.get(p1));

    // There is one rank 1 player
    if (scorer.get(players[0]) > scorer.get(players[1])) {
      maybeSetVP(player, players[0], fundedAward, 5 * multiplier, '1st', builder);
      players.shift();

      if (players.length > 1) {
        // There is one rank 2 player
        if (scorer.get(players[0]) > scorer.get(players[1])) {
          maybeSetVP(player, players[0], fundedAward, 2 * multiplier, '2nd', builder);
        } else {
          // There are at least two rank 2 players
          const score = scorer.get(players[0]);
          while (players.length > 0 && scorer.get(players[0]) === score) {
            maybeSetVP(player, players[0], fundedAward, 2 * multiplier, '2nd', builder);
            players.shift();
          }
        }
      }
    } else {
      // There are at least two rank 1 players
      const score = scorer.get(players[0]);
      while (players.length > 0 && scorer.get(players[0]) === score) {
        maybeSetVP(player, players[0], fundedAward, 5 * multiplier, '1st', builder);
        players.shift();
      }
    }
  });
}
