/* RECON â€” Block Tales-inspired enemy roster and encounter tables.
 *
 * Source: https://block-tales.fandom.com/wiki/Enemy_Index
 * The Enemy Index's 121 listed enemies were filtered to those at or below 51 HP.
 * Any included enemy over 20 HP is a boss. Official bosses at or below 20 HP
 * (plus their parts) fill the existing elite slots; everyone else is a regular enemy.
 * Six enemies above the cutoff are intentionally left out.
 *
 * Names and HP are data from the wiki; the sprites and move patterns below are
 * original RECON interpretations.
 */
(function (global) {
  'use strict';
  const R = (global.Recon = global.Recon || {});
  const ENEMIES = {};
  R.enemies = ENEMIES;

  /* id, name, hp, tag, act, sprite art, colour, glyph, source label */
  const ROSTER = [
  { id: "sharp_nooblet", name: "Sharp Nooblet", hp: 2, tag: "normal", act: 0, art: "assassin", color: "#ef8a5c", glyph: "â—¤", sourceLabel: "Sharp Nooblet" },
  { id: "cultist_noob", name: "Cultist Noob", hp: 4, tag: "normal", act: 0, art: "assassin", color: "#7b50d0", glyph: "â—¤", sourceLabel: "Cultist Noob" },
  { id: "knightly_noob", name: "Knightly Noob", hp: 3, tag: "normal", act: 0, art: "captain", color: "#deaf4d", glyph: "â™œ", sourceLabel: "Knightly Noob" },
  { id: "nooblet", name: "Nooblet", hp: 2, tag: "normal", act: 0, art: "trooper", color: "#f2ca4a", glyph: "â–²", sourceLabel: "Nooblet" },
  { id: "winged_nooblet", name: "Winged Nooblet", hp: 2, tag: "normal", act: 0, art: "drone", color: "#f2ca4a", glyph: "â—ˆ", sourceLabel: "Winged Nooblet" },
  { id: "helmet_noob", name: "Helmet Noob", hp: 3, tag: "normal", act: 0, art: "riot", color: "#98a3b3", glyph: "â–£", sourceLabel: "Helmet Noob" },
  { id: "spiky_killbot", name: "Spiky Killbot", hp: 2, tag: "elite", act: 0, art: "turret", color: "#f0b94f", glyph: "â¬¡", sourceLabel: "Spiky Killbot" },
  { id: "banished_knight", name: "Banished Knight", hp: 12, tag: "elite", act: 0, art: "riot", color: "#808ba0", glyph: "â–£", sourceLabel: "Banished Knight" },
  { id: "crossbow_crony", name: "Crossbow Crony", hp: 4, tag: "normal", act: 0, art: "assassin", color: "#c47d44", glyph: "â—¤", sourceLabel: "Crossbow Crony" },
  { id: "hungry_wolf", name: "Hungry Wolf", hp: 4, tag: "normal", act: 0, art: "hound", color: "#89909c", glyph: "â—£", sourceLabel: "Hungry Wolf" },
  { id: "cheeky_eagle", name: "Cheeky Eagle", hp: 4, tag: "normal", act: 0, art: "drone", color: "#68c4e5", glyph: "â—ˆ", sourceLabel: "Cheeky Eagle" },
  { id: "smugupine", name: "Smugupine", hp: 3, tag: "normal", act: 0, art: "crawler", color: "#b9654b", glyph: "âˆ½", sourceLabel: "Smugupine" },
  { id: "ancient_archer", name: "Ancient Archer", hp: 6, tag: "normal", act: 0, art: "assassin", color: "#ad82d8", glyph: "â—¤", sourceLabel: "Ancient Archer" },
  { id: "loyal_knight", name: "Loyal Knight", hp: 5, tag: "normal", act: 0, art: "captain", color: "#c8a75b", glyph: "â™œ", sourceLabel: "Loyal Knight" },
  { id: "snory_bear", name: "Snory Bear", hp: 4, tag: "normal", act: 0, art: "hound", color: "#aa7c54", glyph: "â—£", sourceLabel: "Snory Bear" },
  { id: "devious_rat", name: "Devious Rat", hp: 3, tag: "normal", act: 0, art: "crawler", color: "#89909c", glyph: "âˆ½", sourceLabel: "Devious Rat" },
  { id: "ant_army", name: "Ant Army", hp: 2, tag: "normal", act: 0, art: "crawler", color: "#b9654b", glyph: "âˆ½", sourceLabel: "Ant Army" },
  { id: "ancient_knight", name: "Ancient Knight", hp: 8, tag: "normal", act: 0, art: "riot", color: "#c8a75b", glyph: "â–£", sourceLabel: "Ancient Knight" },
  { id: "tree_golem", name: "Tree Golem", hp: 8, tag: "normal", act: 0, art: "mech", color: "#7d9865", glyph: "â–¦", sourceLabel: "Tree Golem" },
  { id: "gorilla", name: "Gorilla", hp: 5, tag: "normal", act: 0, art: "hound", color: "#aa7c54", glyph: "â—£", sourceLabel: "Gorilla" },
  { id: "mosquito_swarm", name: "Mosquito Swarm", hp: 3, tag: "normal", act: 0, art: "drone", color: "#68c4e5", glyph: "â—ˆ", sourceLabel: "Mosquito" },
  { id: "venom_wizard", name: "Venom Wizard", hp: 7, tag: "normal", act: 0, art: "assassin", color: "#a887f2", glyph: "â—¤", sourceLabel: "Venom Wizard" },
  { id: "toxic_dartman", name: "Toxic Dartman", hp: 5, tag: "normal", act: 0, art: "assassin", color: "#c47a47", glyph: "â—¤", sourceLabel: "Toxic Dartman" },
  { id: "flying_mantis", name: "Flying Mantis", hp: 4, tag: "normal", act: 0, art: "drone", color: "#b9654b", glyph: "â—ˆ", sourceLabel: "Flying Mantis" },
  { id: "gaur", name: "Gaur", hp: 5, tag: "normal", act: 0, art: "hound", color: "#aa7c54", glyph: "â—£", sourceLabel: "Gaur" },
  { id: "toxic_spearman", name: "Toxic Spearman", hp: 6, tag: "normal", act: 0, art: "trooper", color: "#c47a47", glyph: "â–²", sourceLabel: "Toxic Spearman" },
  { id: "hedgehog", name: "Hedgehog", hp: 3, tag: "normal", act: 0, art: "crawler", color: "#b9654b", glyph: "âˆ½", sourceLabel: "Hedghog" },
  { id: "fella", name: "F'Ella", hp: 12, tag: "normal", act: 0, art: "assassin", color: "#ad82d8", glyph: "â—¤", sourceLabel: "F'Ella" },
  { id: "apparition", name: "Apparition", hp: 6, tag: "normal", act: 0, art: "drone", color: "#7fe0d8", glyph: "â—ˆ", sourceLabel: "Apparition" },
  { id: "squatter", name: "Squatter", hp: 8, tag: "normal", act: 0, art: "crawler", color: "#86ae5f", glyph: "âˆ½", sourceLabel: "Squatter" },
  { id: "sharp_zombie", name: "Sharp Zombie", hp: 6, tag: "normal", act: 0, art: "trooper", color: "#9ac269", glyph: "â–²", sourceLabel: "Sharp Zombie" },
  { id: "big_bandit", name: "Big Bandit", hp: 8, tag: "normal", act: 1, art: "riot", color: "#c47a47", glyph: "â–£", sourceLabel: "Big Bandit" },
  { id: "borange_boy", name: "Borange Boy", hp: 1, tag: "normal", act: 1, art: "crawler", color: "#86ae5f", glyph: "âˆ½", sourceLabel: "Borange Boy" },
  { id: "skeleton", name: "Skeleton", hp: 4, tag: "normal", act: 1, art: "trooper", color: "#d8d1bd", glyph: "â–²", sourceLabel: "Skeleton" },
  { id: "vlad", name: "VLAD", hp: 8, tag: "normal", act: 1, art: "assassin", color: "#ad82d8", glyph: "â—¤", sourceLabel: "VLAD" },
  { id: "confident_boulder", name: "Confident Boulder", hp: 8, tag: "normal", act: 1, art: "mech", color: "#9aa0aa", glyph: "â–¦", sourceLabel: "Confident Boulder" },
  { id: "bandit", name: "Bandit", hp: 7, tag: "normal", act: 1, art: "trooper", color: "#c47a47", glyph: "â–²", sourceLabel: "Bandit" },
  { id: "purple_frog", name: "Purple Frog", hp: 6, tag: "normal", act: 1, art: "crawler", color: "#9c66d8", glyph: "âˆ½", sourceLabel: "Purple Frog" },
  { id: "winged_zombie", name: "Winged Zombie", hp: 6, tag: "normal", act: 1, art: "drone", color: "#9ccd6b", glyph: "â—ˆ", sourceLabel: "Winged Zombie" },
  { id: "bee_happy", name: "Bee Happy", hp: 5, tag: "normal", act: 1, art: "drone", color: "#f0c63e", glyph: "â—ˆ", sourceLabel: "bee Happy" },
  { id: "ghost_of_hax", name: "Ghost of HAX", hp: 7, tag: "normal", act: 1, art: "drone", color: "#7eddd4", glyph: "â—ˆ", sourceLabel: "Ghost of HAX" },
  { id: "smiling_bear", name: "Smiling Bear", hp: 8, tag: "normal", act: 1, art: "hound", color: "#aa7c54", glyph: "â—£", sourceLabel: "Smiling Bear" },
  { id: "zombie", name: "Zombie", hp: 6, tag: "normal", act: 1, art: "trooper", color: "#87ae5d", glyph: "â–²", sourceLabel: "Zombie" },
  { id: "your_bombing_pal", name: "Your Bombing Pal", hp: 5, tag: "normal", act: 1, art: "turret", color: "#e37458", glyph: "â¬¡", sourceLabel: "Your Bombing Pal" },
  { id: "helmet_bandit", name: "Helmet Bandit", hp: 6, tag: "normal", act: 1, art: "riot", color: "#c47a47", glyph: "â–£", sourceLabel: "Helmet Bandit" },
  { id: "mold_man", name: "Mold Man", hp: 8, tag: "normal", act: 1, art: "crawler", color: "#7eac5e", glyph: "âˆ½", sourceLabel: "Mold Man" },
  { id: "phobia", name: "Phobia", hp: 6, tag: "normal", act: 1, art: "crawler", color: "#907ae2", glyph: "âˆ½", sourceLabel: "phobia" },
  { id: "the_left_hand", name: "The Left Hand", hp: 15, tag: "elite", act: 2, art: "mech", color: "#d4ad68", glyph: "â–¦", sourceLabel: "The Left Hand" },
  { id: "blue_noob", name: "Blue Noob", hp: 6, tag: "elite", act: 0, art: "trooper", color: "#4d8df5", glyph: "â–²", sourceLabel: "blue Noob" },
  { id: "the_right_hand", name: "The Right Hand", hp: 15, tag: "elite", act: 2, art: "mech", color: "#d4ad68", glyph: "â–¦", sourceLabel: "The Right Hand" },
  { id: "red_noob", name: "Red Noob", hp: 7, tag: "elite", act: 0, art: "trooper", color: "#ee5350", glyph: "â–²", sourceLabel: "Red Noob" },
  { id: "mimic", name: "Mimic", hp: 8, tag: "normal", act: 1, art: "mech", color: "#c89a50", glyph: "â–¦", sourceLabel: "Mimic" },
  { id: "anubis", name: "Anubis", hp: 8, tag: "normal", act: 1, art: "captain", color: "#d5ad59", glyph: "â™œ", sourceLabel: "Anubis" },
  { id: "mummy", name: "Mummy", hp: 10, tag: "normal", act: 1, art: "trooper", color: "#d1ae7a", glyph: "â–²", sourceLabel: "Mummy" },
  { id: "ramblin_pot", name: "Ramblin' Pot", hp: 6, tag: "normal", act: 1, art: "crawler", color: "#86ae5f", glyph: "âˆ½", sourceLabel: "Rambling Pot" },
  { id: "shotgun_bloke", name: "Shotgun Bloke", hp: 10, tag: "normal", act: 1, art: "trooper", color: "#c47a47", glyph: "â–²", sourceLabel: "Shotgun bloke" },
  { id: "flaming_horse", name: "Flaming Horse", hp: 10, tag: "normal", act: 1, art: "hound", color: "#f38640", glyph: "â—£", sourceLabel: "Flaming Horse" },
  { id: "deleter", name: "Deleter", hp: 9, tag: "normal", act: 1, art: "assassin", color: "#ad82d8", glyph: "â—¤", sourceLabel: "Deleter" },
  { id: "vulture", name: "Vulture", hp: 8, tag: "normal", act: 1, art: "drone", color: "#89909c", glyph: "â—ˆ", sourceLabel: "Vulture" },
  { id: "flame_warrior", name: "Flame Warrior", hp: 8, tag: "normal", act: 1, art: "assassin", color: "#ff8947", glyph: "â—¤", sourceLabel: "Flame Warrior" },
  { id: "tomb_raider", name: "Tomb Raider", hp: 10, tag: "normal", act: 1, art: "trooper", color: "#cfa974", glyph: "â–²", sourceLabel: "Tomb Raider" },
  { id: "vessel", name: "Vessel", hp: 2, tag: "normal", act: 1, art: "drone", color: "#7fe0d8", glyph: "â—ˆ", sourceLabel: "Vessel" },
  { id: "pirate", name: "Pirate", hp: 10, tag: "normal", act: 1, art: "trooper", color: "#ce984b", glyph: "â–²", sourceLabel: "Pirate" },
  { id: "flintlock_pirate", name: "Flintlock Pirate", hp: 10, tag: "normal", act: 2, art: "assassin", color: "#a66e49", glyph: "â—¤", sourceLabel: "Flintlock Pirate" },
  { id: "megaphone_man", name: "Megaphone Man", hp: 10, tag: "normal", act: 2, art: "trooper", color: "#c37e48", glyph: "â–²", sourceLabel: "Megaphone Man" },
  { id: "pirate_spirit", name: "Pirate Spirit", hp: 2, tag: "normal", act: 2, art: "drone", color: "#7fe0d8", glyph: "â—ˆ", sourceLabel: "Pirate Spirit" },
  { id: "spiky_devil", name: "Spiky Devil", hp: 6, tag: "normal", act: 2, art: "crawler", color: "#86ae5f", glyph: "âˆ½", sourceLabel: "Spiky devil" },
  { id: "nasty_badger", name: "Nasty Badger", hp: 6, tag: "normal", act: 2, art: "hound", color: "#89909c", glyph: "â—£", sourceLabel: "Nasty Badger" },
  { id: "scarab", name: "Scarab", hp: 6, tag: "normal", act: 2, art: "crawler", color: "#b9654b", glyph: "âˆ½", sourceLabel: "Scrab" },
  { id: "scorched_statue", name: "Scorched Statue", hp: 8, tag: "normal", act: 2, art: "mech", color: "#b68c5a", glyph: "â–¦", sourceLabel: "Scorched Statue" },
  { id: "camel", name: "Camel?", hp: 10, tag: "normal", act: 2, art: "hound", color: "#aa7c54", glyph: "â—£", sourceLabel: "Camel?" },
  { id: "astral_summoner", name: "Astral Summoner", hp: 12, tag: "normal", act: 2, art: "assassin", color: "#88c8f2", glyph: "â—¤", sourceLabel: "Astral Summoner" },
  { id: "astral_elite", name: "Astral Elite", hp: 10, tag: "normal", act: 2, art: "captain", color: "#88c8f2", glyph: "â™œ", sourceLabel: "Astral Elite" },
  { id: "redcliff_archer", name: "Redcliff Archer", hp: 6, tag: "normal", act: 2, art: "assassin", color: "#ad82d8", glyph: "â—¤", sourceLabel: "Redcliff Archer" },
  { id: "astral_mage", name: "Astral Mage", hp: 8, tag: "normal", act: 2, art: "assassin", color: "#88c8f2", glyph: "â—¤", sourceLabel: "Astral Mage" },
  { id: "sky_healer", name: "Sky Healer", hp: 10, tag: "normal", act: 2, art: "assassin", color: "#88c8f2", glyph: "â—¤", sourceLabel: "Sky healer" },
  { id: "redcliff_bugler", name: "Redcliff Bugler", hp: 7, tag: "normal", act: 2, art: "trooper", color: "#d3a140", glyph: "â–²", sourceLabel: "Redcliff Bugler" },
  { id: "pterosaur", name: "Pterosaur", hp: 8, tag: "normal", act: 2, art: "drone", color: "#7fa6a1", glyph: "â—ˆ", sourceLabel: "Pterosaus" },
  { id: "wind_spirit", name: "Wind Spirit", hp: 12, tag: "normal", act: 2, art: "drone", color: "#7fe0d8", glyph: "â—ˆ", sourceLabel: "Wind spirit" },
  { id: "magewalker", name: "Magewalker", hp: 6, tag: "normal", act: 2, art: "assassin", color: "#a887f2", glyph: "â—¤", sourceLabel: "Mage Walker" },
  { id: "sky_smasher", name: "Sky Smasher", hp: 8, tag: "normal", act: 2, art: "riot", color: "#88c8f2", glyph: "â–£", sourceLabel: "Sky Basher" },
  { id: "chosen", name: "Chosen", hp: 8, tag: "normal", act: 2, art: "captain", color: "#ecd06a", glyph: "â™œ", sourceLabel: "Chosen" },
  { id: "ghost_spirit", name: "Ghost Spirit", hp: 12, tag: "normal", act: 2, art: "drone", color: "#7fe0d8", glyph: "â—ˆ", sourceLabel: "Ghost Spirit" },
  { id: "dark_spirit", name: "Dark Spirit", hp: 12, tag: "normal", act: 2, art: "drone", color: "#7fe0d8", glyph: "â—ˆ", sourceLabel: "Dark Spirit" },
  { id: "venom_spirit", name: "Venom Spirit", hp: 12, tag: "normal", act: 2, art: "drone", color: "#7fe0d8", glyph: "â—ˆ", sourceLabel: "venom Spirit" },
  { id: "redcliff_knight", name: "Redcliff Knight", hp: 7, tag: "normal", act: 2, art: "captain", color: "#c8a75b", glyph: "â™œ", sourceLabel: "Redcliff Knight" },
  { id: "basher", name: "Basher", hp: 7, tag: "normal", act: 2, art: "riot", color: "#8d98aa", glyph: "â–£", sourceLabel: "Basher" },
  { id: "astral_minion", name: "Astral Minion", hp: 5, tag: "normal", act: 2, art: "crawler", color: "#88c8f2", glyph: "âˆ½", sourceLabel: "Astral Minion" },
  { id: "flying_cloudie", name: "Flying Cloudie", hp: 12, tag: "normal", act: 2, art: "drone", color: "#88c8f2", glyph: "â—ˆ", sourceLabel: "Flying Cloudie" },
  { id: "oculet", name: "Oculet", hp: 8, tag: "normal", act: 2, art: "drone", color: "#7b8eaf", glyph: "â—ˆ", sourceLabel: "Oculet" },
  { id: "sky_knight", name: "Sky Knight", hp: 8, tag: "normal", act: 2, art: "captain", color: "#88c8f2", glyph: "â™œ", sourceLabel: "Sky knight" },
  { id: "turkey", name: "Turkey", hp: 20, tag: "elite", act: 2, art: "hound", color: "#c9865c", glyph: "â—£", sourceLabel: "Turkey" },
  { id: "purple_noob", name: "Purple Noob", hp: 14, tag: "elite", act: 1, art: "trooper", color: "#a25be1", glyph: "â–²", sourceLabel: "Purple Noob" },
  { id: "green_noob", name: "Green Noob", hp: 16, tag: "elite", act: 1, art: "trooper", color: "#52c86a", glyph: "â–²", sourceLabel: "Green Noob" },
  { id: "supreme_ant", name: "Supreme Ant", hp: 10, tag: "elite", act: 0, art: "crawler", color: "#c65b42", glyph: "âˆ½", sourceLabel: "Suprime Ant" },
  { id: "komodo_dragon", name: "Komodo Dragon", hp: 20, tag: "elite", act: 1, art: "hound", color: "#6da85d", glyph: "â—£", sourceLabel: "Komondo Dragon" },
  { id: "temple_guardian", name: "Temple Guardian", hp: 15, tag: "elite", act: 2, art: "overseer", color: "#d0a55f", glyph: "â—‰", sourceLabel: "Temple Guardian" },
  { id: "sentient_statue", name: "Sentient Statue", hp: 14, tag: "elite", act: 1, art: "mech", color: "#a3a19b", glyph: "â–¦", sourceLabel: "Sentient statue" },
  { id: "slasher", name: "Slasher", hp: 30, tag: "boss", act: 0, art: "assassin", color: "#f3616d", glyph: "â—¤", sourceLabel: "Slasher" },
  { id: "azuri", name: "Azuri", hp: 30, tag: "boss", act: 0, art: "director", color: "#5ba9ff", glyph: "â˜¼", sourceLabel: "Azuri" },
  { id: "bigfoot", name: "Bigfoot", hp: 30, tag: "boss", act: 0, art: "hound", color: "#a77a4f", glyph: "â—£", sourceLabel: "Bigfoot" },
  { id: "reginald", name: "Reginald", hp: 40, tag: "boss", act: 1, art: "gatekeeper", color: "#8a7dff", glyph: "Î©", sourceLabel: "Reginald" },
  { id: "griefer", name: "Griefer", hp: 40, tag: "boss", act: 1, art: "gatekeeper", color: "#ef865a", glyph: "Î©", sourceLabel: "Griefer2" },
  { id: "the_great_flocci", name: "The Great Flocci", hp: 30, tag: "boss", act: 0, art: "overseer", color: "#e5bd45", glyph: "â—‰", sourceLabel: "The Great Flocci" },
  { id: "robur", name: "Robur", hp: 25, tag: "boss", act: 0, art: "gatekeeper", color: "#8d99ad", glyph: "Î©", sourceLabel: "Robur" },
  { id: "solitude", name: "Solitude", hp: 40, tag: "boss", act: 1, art: "director", color: "#7086ff", glyph: "â˜¼", sourceLabel: "Solitude" },
  { id: "greed", name: "Greed", hp: 34, tag: "boss", act: 1, art: "director", color: "#e7b43a", glyph: "â˜¼", sourceLabel: "Greed" },
  { id: "captain_trotter", name: "Captain Trotter", hp: 40, tag: "boss", act: 1, art: "captain", color: "#d89b35", glyph: "â™œ", sourceLabel: "Captain Trotter" },
  { id: "fear", name: "Fear", hp: 50, tag: "boss", act: 2, art: "overseer", color: "#9659dc", glyph: "â—‰", sourceLabel: "Fear" },
  { id: "noobador", name: "Noobador", hp: 30, tag: "boss", act: 0, art: "gatekeeper", color: "#ef6a50", glyph: "Î©", sourceLabel: "Noobador" },
  { id: "blackrock_king", name: "Blackrock King", hp: 50, tag: "boss", act: 2, art: "gatekeeper", color: "#ea5d75", glyph: "Î©", sourceLabel: "CruelkingDX" },
  { id: "cruel_king", name: "Cruel King", hp: 30, tag: "boss", act: 1, art: "gatekeeper", color: "#6d82e7", glyph: "Î©", sourceLabel: "Cruel King" },
  { id: "bubonic_plant", name: "Bubonic Plant", hp: 40, tag: "boss", act: 2, art: "overseer", color: "#72b556", glyph: "â—‰", sourceLabel: "Bubonic plant" },
  { id: "hatred", name: "Hatred", hp: 50, tag: "boss", act: 2, art: "overseer", color: "#b43d59", glyph: "â—‰", sourceLabel: "Hatred" },
  { id: "toothy_deer", name: "Toothy Deer", hp: 40, tag: "boss", act: 2, art: "hound", color: "#b88f61", glyph: "â—£", sourceLabel: "Toothy Deer" },
  ];

  const EXCLUDED = [{"name":"Mutant","hp":100,"sourceLabel":"Mutant"},{"name":"Supreme Mosquito","hp":60,"sourceLabel":"Suprime Mosquito"},{"name":"The Ancients","hp":60,"sourceLabel":"The ancients"},{"name":"Frostmaw","hp":80,"sourceLabel":"Frostmaw"},{"name":"Finn McCool","hp":100,"sourceLabel":"Finn McCool"},{"name":"Opticus the Magnificent","hp":600,"sourceLabel":"The Magnificent"}];
  const HP_CAP = 51;
  const BOSS_THRESHOLD = 20;

  const ART_COLORS = {"trooper":"#d3a140","riot":"#8d98aa","captain":"#cba555","shock":"#70c7df","praetorian":"#e3914d","assassin":"#ad82d8","drone":"#68c4e5","hound":"#a87850","crawler":"#86ae5f","mech":"#9a9ba3","turret":"#ca9b51","gatekeeper":"#df5a67","overseer":"#b363d6","director":"#f0ad45"};
  const GLYPHS = {"trooper":"â–²","riot":"â–£","captain":"â™œ","shock":"ÏŸ","praetorian":"â™›","assassin":"â—¤","drone":"â—ˆ","hound":"â—£","crawler":"âˆ½","mech":"â–¦","turret":"â¬¡","gatekeeper":"Î©","overseer":"â—‰","director":"â˜¼"};

  /* Enemy attack styles. The block window is the amount of time the player
   * has to press Block while the enemy is attacking. */
  R.attackStyles = {
    instant: { id: 'instant', name: 'Instant Rush', blockMs: 500, desc: 'The enemy dashes in immediately. Block window: 0.5 seconds.' },
    rush: { id: 'rush', name: 'Rush', blockMs: 600, desc: 'The enemy closes to a stand-off, then rushes. Block window: 0.6 seconds.' },
    slam: { id: 'slam', name: 'Jump Slam', blockMs: 800, desc: 'The enemy leaps up and slams down. Block window: 0.8 seconds.' }
  };
  const ATTACK_STYLE_BY_ART = {
    trooper: 'rush', riot: 'slam', captain: 'rush', shock: 'instant', praetorian: 'slam',
    assassin: 'instant', drone: 'instant', hound: 'instant', crawler: 'instant',
    mech: 'slam', turret: 'rush', gatekeeper: 'slam', overseer: 'rush', director: 'rush'
  };

  function attack(value, hits) {
    const effect = { op: 'atk', value: value };
    if (hits) effect.hits = hits;
    return effect;
  }
  function block(value) { return { op: 'blk', value: value }; }
  function strength(value) { return { op: 'buff', status: 'strength', value: value }; }
  function status(name, value) { return { op: 'debuff', status: name, value: value }; }
  function heal(value) { return { op: 'heal', value: value }; }

  function powerFor(row) {
    if (row.tag === 'boss') return 5 + Math.floor(row.hp / 4);
    if (row.tag === 'elite') return 4 + Math.floor(row.hp / 2);
    return 2 + Math.floor(row.hp / 3);
  }

  function styleMoves(row, p) {
    const b = Math.max(2, Math.round(p * 0.8));
    const half = Math.max(1, Math.floor(p / 2));
    const elitePlus = row.tag !== 'normal';
    const guard = elitePlus ? [block(b), strength(1)] : [block(b)];
    switch (row.art) {
      case 'captain':
        return {
          moves: {
            a: { name: 'Cleave', effects: [attack(p + 1)] },
            b: { name: 'Command', effects: [block(b), status('weak', 2)] },
            c: { name: 'Execution', effects: [attack(p + (elitePlus ? 4 : 1))] }
          },
          pattern: row.tag === 'normal' ? ['a', 'c', 'b'] : ['b', 'a', 'c', 'a']
        };
      case 'riot':
        return {
          moves: {
            a: { name: 'Slam', effects: [attack(p)] },
            b: { name: 'Brace', effects: guard },
            c: { name: 'Crush', effects: [attack(p + (elitePlus ? 3 : 1)), status('frail', 1)] }
          },
          pattern: row.tag === 'normal' ? ['a', 'b', 'c', 'a'] : ['b', 'a', 'c', 'a']
        };
      case 'shock':
        return {
          moves: {
            a: { name: 'Arc', effects: [attack(p), status('vulnerable', 1)] },
            b: { name: 'Charge', effects: guard },
            c: { name: 'Surge', effects: [attack(p + 2)] }
          },
          pattern: row.tag === 'normal' ? ['a', 'b', 'c'] : ['b', 'a', 'c', 'a']
        };
      case 'praetorian':
        return {
          moves: {
            a: { name: 'Cleave', effects: [attack(p + 1)] },
            b: { name: 'Stance', effects: guard },
            c: { name: 'Assault', effects: [attack(half, 2), status('vulnerable', 1)] }
          },
          pattern: row.tag === 'normal' ? ['a', 'b', 'c'] : ['b', 'a', 'c', 'a']
        };
      case 'assassin':
        return {
          moves: {
            a: { name: 'Slash', effects: [attack(p)] },
            b: { name: 'Feint', effects: [block(b), status('weak', 1)] },
            c: { name: 'Flurry', effects: [attack(half, 2)] }
          },
          pattern: row.tag === 'normal' ? ['a', 'c', 'a', 'b'] : ['b', 'a', 'c', 'a']
        };
      case 'hound':
        return {
          moves: {
            a: { name: 'Bite', effects: [attack(p)] },
            b: { name: 'Howl', effects: [block(b), strength(1)] },
            c: { name: 'Maul', effects: [attack(half, 2), status('vulnerable', 1)] }
          },
          pattern: row.tag === 'normal' ? ['a', 'a', 'b', 'c'] : ['b', 'a', 'c', 'a']
        };
      case 'drone':
        return {
          moves: {
            a: { name: 'Dart', effects: [attack(p)] },
            b: { name: 'Screech', effects: [block(b), status('weak', 2)] },
            c: { name: 'Dive', effects: [attack(p + (elitePlus ? 3 : 1))] }
          },
          pattern: row.tag === 'normal' ? ['a', 'b', 'c', 'a'] : ['b', 'a', 'c', 'a']
        };
      case 'crawler':
        return {
          moves: {
            a: { name: 'Gnaw', effects: [attack(p)] },
            b: { name: 'Skitter', effects: [block(b)] },
            c: { name: 'Sting', effects: [attack(Math.max(1, p - 1)), status('toxin', 2)] }
          },
          pattern: row.tag === 'normal' ? ['a', 'c', 'a', 'b'] : ['b', 'a', 'c', 'a']
        };
      case 'mech':
        return {
          moves: {
            a: { name: 'Slam', effects: [attack(p)] },
            b: { name: 'Plating', effects: guard },
            c: { name: 'Quake', effects: [attack(p + (elitePlus ? 3 : 1)), status('frail', 1)] }
          },
          pattern: row.tag === 'normal' ? ['a', 'b', 'a', 'c'] : ['b', 'a', 'c', 'a']
        };
      case 'turret':
        return {
          moves: {
            a: { name: 'Shot', effects: [attack(p)] },
            b: { name: 'Overwatch', effects: guard },
            c: { name: 'Burst', effects: [attack(half, 2), status('weak', 1)] }
          },
          pattern: row.tag === 'normal' ? ['a', 'a', 'b', 'c'] : ['b', 'a', 'c', 'a']
        };
      case 'gatekeeper':
        return {
          moves: {
            a: { name: 'Cleave', effects: [attack(p + 1)] },
            b: { name: 'Barrier', effects: [block(b + 2), strength(1)] },
            c: { name: 'Command', effects: [status('weak', 2), status('frail', 2)] },
            d: { name: 'Execute', effects: [attack(p + 4)] }
          },
          pattern: ['a', 'b', 'c', 'a', 'd']
        };
      case 'overseer':
        return {
          moves: {
            a: { name: 'Beam', effects: [attack(p + 1), status('burn', 2)] },
            b: { name: 'Focus', effects: [block(b), strength(1)] },
            c: { name: 'Drain', effects: [attack(Math.max(1, p - 1)), heal(2)] },
            d: { name: 'Execute', effects: [attack(p + 4)] }
          },
          pattern: ['a', 'c', 'b', 'a', 'd']
        };
      case 'director':
        return {
          moves: {
            a: { name: 'Command', effects: [status('weak', 2), status('frail', 2), block(b)] },
            b: { name: 'Barrage', effects: [attack(half, 2)] },
            c: { name: 'Ward', effects: [block(b + 2), strength(1)] },
            d: { name: 'Execute', effects: [attack(p + 4)] }
          },
          pattern: ['a', 'b', 'c', 'b', 'd']
        };
      case 'trooper':
      default:
        return {
          moves: {
            a: { name: 'Strike', effects: [attack(p)] },
            b: { name: 'Guard', effects: guard },
            c: { name: 'Double Tap', effects: [attack(half, 2), status('weak', 1)] }
          },
          pattern: row.tag === 'normal' ? ['a', 'b', 'a', 'c'] : ['b', 'a', 'c', 'a']
        };
    }
  }

  ROSTER.forEach(function (row) {
    const p = powerFor(row);
    const built = styleMoves(row, p);
    const pattern = row.tag === 'boss' && !['gatekeeper', 'overseer', 'director'].includes(row.art)
      ? ['b', 'a', 'c', 'a', 'c']
      : built.pattern;
    const def = {
      id: row.id,
      name: row.name,
      act: row.act,
      tag: row.tag,
      hp: [row.hp, row.hp],
      glyph: row.glyph,
      color: row.color,
      art: row.art,
      attackStyle: ATTACK_STYLE_BY_ART[row.art] || 'rush',
      sourceLabel: row.sourceLabel,
      moves: built.moves,
      pattern: pattern
    };
    if (row.tag === 'boss') {
      def.phase2 = {
        threshold: 0.4,
        pattern: pattern.slice(-1).concat(pattern.slice(0, -1), pattern.slice(-1)),
        buff: { status: 'strength', value: 1 },
        announce: row.name + ' drops its restraint and presses the attack.'
      };
      /* The second- and third-act bosses field permanent Defense 1. The third
       * act's bosses also call in a low-tier enemy every fourth combat turn. */
      if (row.act >= 1) def.defense = 1;
      if (row.act === 2) def.summonEvery = 4;
    }
    ENEMIES[row.id] = def;
  });

  /* Weak Act I regulars used as third-act boss reinforcements. These are
   * deliberately limited to the low-tier end of the roster. */
  R.lowTierEnemyIds = Object.keys(ENEMIES).filter(function (id) {
    const def = ENEMIES[id];
    return def.tag === 'normal' && def.act === 0 && def.hp[0] <= 4;
  });

  R.encounters = {
    normal: [[["sharp_nooblet","cultist_noob"],["knightly_noob","nooblet"],["winged_nooblet"],["helmet_noob","crossbow_crony"],["hungry_wolf","cheeky_eagle"],["smugupine"],["ancient_archer","loyal_knight"],["snory_bear","devious_rat"],["ant_army"],["ancient_knight","tree_golem"],["gorilla","mosquito_swarm"],["venom_wizard"],["toxic_dartman","flying_mantis"],["gaur","toxic_spearman"],["hedgehog"],["fella","apparition"],["squatter","sharp_zombie"],["nooblet","winged_nooblet","sharp_nooblet"],["hungry_wolf","snory_bear","cheeky_eagle"],["ancient_archer","loyal_knight","ancient_knight"],["toxic_dartman","toxic_spearman","venom_wizard"]],[["big_bandit","borange_boy"],["skeleton","vlad"],["confident_boulder"],["bandit","purple_frog"],["winged_zombie","bee_happy"],["ghost_of_hax"],["smiling_bear","zombie"],["your_bombing_pal","helmet_bandit"],["mold_man"],["phobia","mimic"],["anubis","mummy"],["ramblin_pot"],["shotgun_bloke","flaming_horse"],["deleter","vulture"],["flame_warrior"],["tomb_raider","vessel"],["pirate"],["skeleton","zombie","mummy"],["bandit","big_bandit","helmet_bandit"],["deleter","vulture","flame_warrior"],["tomb_raider","vessel","phobia"]],[["flintlock_pirate","megaphone_man"],["pirate_spirit","spiky_devil"],["nasty_badger"],["scarab","scorched_statue"],["camel","astral_summoner"],["astral_elite"],["redcliff_archer","astral_mage"],["sky_healer","redcliff_bugler"],["pterosaur"],["wind_spirit","magewalker"],["sky_smasher","chosen"],["ghost_spirit"],["dark_spirit","venom_spirit"],["redcliff_knight","basher"],["astral_minion"],["flying_cloudie","oculet"],["sky_knight"],["astral_mage","astral_elite","astral_minion"],["sky_healer","sky_knight","sky_smasher"],["redcliff_archer","redcliff_bugler","redcliff_knight"],["wind_spirit","ghost_spirit","dark_spirit"]]],
    elite: [[["blue_noob","red_noob"],["spiky_killbot"],["supreme_ant"],["banished_knight"]],[["green_noob","purple_noob"],["sentient_statue"],["komodo_dragon"]],[["the_left_hand","the_right_hand"],["temple_guardian"],["turkey"]]],
    boss: [["robur","slasher","azuri","bigfoot","the_great_flocci","noobador"],["cruel_king","greed","reginald","griefer","solitude","captain_trotter"],["bubonic_plant","toothy_deer","fear","blackrock_king","hatred"]]
  };

  R.enemyRoster = {
    source: 'Block Tales Enemy Index',
    sourceUrl: 'https://block-tales.fandom.com/wiki/Enemy_Index',
    indexEntries: 121,
    hpCap: HP_CAP,
    bossThreshold: BOSS_THRESHOLD,
    included: 115,
    counts: { normal: 85, elite: 13, boss: 17 },
    excluded: EXCLUDED
  };
  R.titleFoes = ['nooblet', 'banished_knight', 'cruel_king'];
})(typeof window !== 'undefined' ? window : globalThis);
