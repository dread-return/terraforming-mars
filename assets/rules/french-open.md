# French Open

Status: Available | Source: player-designed cards by winners of the French Terraforming Mars championship (text-only prototype, English names)

## What is it?

A small cards-only fan expansion. Over the years, winners of the French championship designed their own cards; this set gathers them. There are no new rules or tokens: just cards that bend the familiar ones in new directions, from moving your cities across the sand to doubling another card's effect.

## What's New

- 15 project cards: 4 active (blue), 5 automated (green) and 6 events (red)
- 7 corporations
- 6 preludes

## Setting up

Tick **French Open** in the Fan Expansions column of the create-game form. Nothing else is ticked with it.

- **Preludes** are only dealt when **Prelude** is ticked, as usual.
- **First Colony** (a prelude that places a colony and gives a trade fleet) only joins when **Colonies** is ticked too.
- Everything else works with any map, any number of players and any other expansions.

The corporations appear under "French Open" in the custom corporation list. None of them needs another expansion, so none shows an extra expansion icon there.

## Cards

| Card | Type | Cost | Tags | Requirement | Text |
|---|---|---|---|---|---|
| Burners | active | 14 | plant | – | Action: spend 1 plant to gain 4 heat. +2 heat production |
| Project Incubator | active | 12 | science | – | Action: reveal and discard a card from hand, then reveal cards until one shares a tag with it, and take it. +1 TR |
| Planning Restriction | active | 3 | – | – | Effect: in the research phase, keep no cards to gain 5 M€; keep more than 1 and pay 5 M€ extra |
| Baths of Olympus | active | 17 | city, building | 2 oceans | Effect: raising the temperature with heat costs 6 heat. −1 energy production, +3 heat production, a city next to an ocean |
| Hydraulic City | automated | 34 | city, building | 5 oceans | City on top of an ocean (still an ocean). −1 energy production, +2 TR, draw 1 card per 2 oceans in play |
| Massive Evaporation | automated | 12 | – | 8 oceans | +2 temperature, +1 TR |
| Optimized Irrigation | automated | 16 | plant | −10 °C | +1 M€ production per greenery in play next to an ocean |
| Heat Network | automated | 10 | power, building | – | +2 heat production, or +6 with 3 power tags |
| Shareholders' Meeting | automated | 13 | earth | – | Gain 1 M€ per card in every player's hand |
| Public Contract Distribution | event | 5 | earth | – | Reveal 5 cards and take one; then each other player in turn order may pay you 2 M€ to take one. Discard the rest. +1 TR |
| Joule Effect | event | 10 | power | – | Gain heat equal to your energy plus heat production |
| Investment in Research | event | 8 | science | – | Your cards cost 2 M€ less for the rest of this generation |
| Shooting Star Rain | event | 12 | space | – | Raise a global parameter of your choice; gain 2 standard resources |
| Retroforming | event | 15 | – | – | Lower temperature and oxygen 1 step each; remove an ocean tile |
| Residence Tax | event | 3 | – | – | Every player loses 3 M€ per city they own. −1 TR |

| Prelude | Tags | Text |
|---|---|---|
| Compromise | – | −2 TR, +8 M€ production |
| Industrial Generators | power | +2 energy production; reveal until 2 building cards and take them |
| First Colony | space | Place a colony; gain a trade fleet (needs Colonies) |
| Ebony Project | plant | Effect: gain 1 standard resource when you place a greenery, this one included. Place a greenery |
| Commercial Prospecting | earth | +1 M€ production; you may spend X M€ (at least 3) to draw X cards and keep 3 |
| Second Chance | – | Discard any number of cards and draw as many; +3 M€ production |

| Corporation | Start | Tags | Text |
|---|---|---|---|
| Desertron | 42 M€, +1 energy production | building | First action: reveal until a card that places a non-ocean tile. Action: move one of your tiles to an empty, unreserved area next to it |
| GreenPower | 48 M€ | science, plant | Effects: science and plant cards cost 1 M€ less; gain 3 M€ per greenery you place |
| Thieves' Guild | 50 M€ | – | Action: move one of your effect cards onto the guild. Effect: that card's effect applies twice |
| Workers' Guild | 24 M€, 10 steel, +2 steel production | building | Action: play a card from hand, paying with steel as if it had a building tag |
| Ludophiles of Asnières and Beyond | 50 M€ | – | First action: copy a corporation an opponent discarded (not its start) |
| Green Sun | 43 M€, +1 steel and +1 plant production | plant | Effect: when any player raises a global parameter, add a science resource here or spend one for 1 plant or 1 steel |
| World Series of Mars | 35 M€ | earth | First action: reveal a card per player, keep one and give one to each other player. Effect: 1 M€ per matching tag you already have when you play a card (max 3) |

## How this differs from the source

The source gives names, costs, text and the card colour only. These were filled in for this fork:

- **Tags** were chosen to fit each card's theme (see the tables above). The source has none.
- **Shooting Star Rain** has no cost in the source; it costs 12 M€ here.
- No card scores victory points: the source mentions none.
- Two cards were left out because the game already has them: **Landscaper** (same as Rooftop Gardens from Corporate Betterments) and the prelude **Industrial Espionage** (same as Eternity's Rummaging Through the Trash).
- **Public Contract Distribution** was changed so it doesn't repeat Pathfinders' Charity Donation: the other players now pay you 2 M€ for each card they take, and may decline.
- Corporation logos were designed for this fork, since the source cards are text only.

## Rulings

- **Desertron**: any of your tiles on Mars land can move (not oceans, ocean cities or hazards). It follows the normal rules for its type (a city can't end up next to another city; a greenery goes next to your tiles if it can), ignoring its own old spot. You collect the new area's printed bonus and ocean adjacency bonus. Moving doesn't change the oxygen or TR, and doesn't trigger "when a tile is placed" effects. Its first action counts cards that place a city, greenery or special tile.
- **Thieves' Guild**: you choose among your blue cards with an effect that triggers on something (a card played, a tile placed, a standard project, a TR raise, a colony, a resource added, a global parameter) or a cost discount. That effect applies twice: triggers fire twice and discounts double. Effects that change a rule (like Baths of Olympus' heat cost) can't be chosen. The card stays in your tableau for tags and VP.
- **Workers' Guild**: steel pays for any card through the action, at your usual steel value. The action is your turn's action.
- **Ludophiles**: the copy joins your tableau with its effects and its action, but none of its starting M€, production, resources or first action. Corporations whose effect is set up when they are played (Helion's heat as M€, for example) don't bring that part. In solo games you copy one of your own discarded corporations.
- **Green Sun**: it reacts to every step, so a +2 temperature card gives two choices. With no science resource on the card, one is added without asking.
- **World Series of Mars**: for each tag on the card you play, you count the tags of that kind you already had (the card itself doesn't count). The event tag doesn't count.
- **Planning Restriction**: "more than 1" means 2 or more; the extra 5 M€ is paid once per research phase, not per card.
- **Public Contract Distribution**: a player with less than 2 M€ isn't offered a card. Once the 5 cards are gone, later players get nothing.
- **Retroforming**: lowering the parameters doesn't cost anyone TR. A maxed-out oxygen can't be lowered (the engine's usual rule).
- **Residence Tax**: every player counts all the cities they own, on Mars and off it. You pay too.
