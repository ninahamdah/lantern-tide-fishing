// LANTERN TIDE FISHING — data: 42 named fish, 9 tide pools, 3 leviathan bosses.
// Every number in the title is synced to this file: FISH.length = 42,
// POOLS.length = 9, BOSSES.length = 3 (asserted in main.js at boot).

export const POOLS = [
  { name: "Ember Lantern Dock", depth: "2 m", unlock: 0, hue: 18, note: "Paper lanterns, sleepy perch" },
  { name: "Paper Moon Shallows", depth: "4 m", unlock: 120, hue: 42, note: "Moonlit fry under the stalls" },
  { name: "Bell Buoy Reef", depth: "7 m", unlock: 300, hue: 160, note: "BOSS: Old Bellback rings here" },
  { name: "Jade Market Channel", depth: "9 m", unlock: 550, hue: 140, note: "Barges, crates, bold carp" },
  { name: "Copperfin Shoals", depth: "12 m", unlock: 900, hue: 28, note: "Copper schools flash at dusk" },
  { name: "Drowned Festival Gate", depth: "16 m", unlock: 1400, hue: 265, note: "BOSS: The Lantern Eater nests" },
  { name: "Glass Eel Trench", depth: "22 m", unlock: 2100, hue: 190, note: "Transparent eels, cold current" },
  { name: "Starfall Basin", depth: "30 m", unlock: 3000, hue: 230, note: "Meteor glass on the bed" },
  { name: "The Ninth Bell Deep", depth: "44 m", unlock: 4200, hue: 330, note: "BOSS: Mother of Nine Bells" },
];

// [name, pool(0-8), baseKg, baseCoins, rarity 0 common .. 4 legendary, bodyColor, finColor]
const RAW_FISH = [
  ["Ember Perch",0,0.6,14,0,"#e8873a","#ffd166"],["Lantern Fry",0,0.3,9,0,"#f2c14e","#fff3b0"],
  ["Dockside Dace",0,0.5,12,0,"#9db8c4","#e8f4f8"],["Cinder Goby",0,0.4,16,1,"#8a5a44","#ffb703"],
  ["Festival Koi",0,1.8,64,2,"#f4f1de","#e63946"],["Moonpaper Minnow",1,0.3,15,0,"#dfe7fd","#ffd6ff"],
  ["Pale Lanternfish",1,0.7,26,1,"#ffe5b4","#ff9e5e"],["Shallow Mooncarp",1,1.4,44,1,"#b8c6e8","#7f7fd5"],
  ["Silver Stall Trout",1,1.1,52,2,"#cfd8dc","#4fc3f7"],["Nine-Bell Smelt",1,0.5,38,2,"#fff1c9","#f4a261"],
  ["Bell Buoy Bass",2,2.6,88,1,"#5e8c61","#d9ed92"],["Reef Lantern Snapper",2,2.2,96,2,"#ef6f6c","#ffd166"],
  ["Tidebell Grouper",2,4.8,170,2,"#6a7f5c","#f2cc8f"],["Copper Bell Eel",2,3.1,150,3,"#b87333","#ffe5b4"],
  ["OLD BELLBACK",2,38.0,2400,4,"#3d6b6f","#ffd166"],
  ["Jade Channel Carp",3,3.4,120,1,"#4caf7d","#d9ed92"],["Market Catfish",3,5.2,165,2,"#5c6b73","#f4a261"],
  ["Cratehide Sturgeon",3,7.5,260,3,"#7a6c5d","#e9c46a"],["Barge Lantern Pike",3,4.4,210,2,"#588157","#fefae0"],
  ["Copperfin Runner",4,1.9,110,1,"#d97b4f","#ffd166"],["Shoal Lantern Mackerel",4,1.6,98,1,"#4f86c6","#a8dadc"],
  ["Emberfin Hollowfish",4,2.8,185,2,"#e76f51","#ffd166"],["Dusk Copper Tuna",4,9.6,420,3,"#38618c","#f4a261"],
  ["Festival Gate Ray",5,6.8,380,3,"#6d6875","#ffb4a2"],["Drowned Lantern Angler",5,5.5,460,3,"#3a506b","#ffd166"],
  ["Paper Ghost Koi",5,3.9,520,4,"#f8f9fa","#e63946"],
  ["THE LANTERN EATER",5,64.0,5200,4,"#2b2d5c","#ff9e5e"],
  ["Glass Eel",6,1.2,300,2,"#caf0f8","#90e0ef"],["Trench Lantern Viperfish",6,2.4,480,3,"#14213d","#ffd166"],
  ["Cold Current Haddock",6,3.6,340,2,"#8ecae6","#ffffff"],["Abyss Paperfish",6,2.0,610,4,"#e0e1dd","#778da9"],
  ["Starfall Trout",7,2.7,560,3,"#5e60ce","#ffd6ff"],["Meteor Glass Carp",7,5.9,780,3,"#6930c3","#80ffdb"],
  ["Basin Lantern Shark",7,14.5,1150,4,"#4361ee","#ffd166"],["Comet Koi",7,4.2,940,4,"#f72585","#ffd166"],
  ["Ninth Bell Cod",8,6.4,900,3,"#355070","#e9c46a"],["Deep Lantern Leviathan Fry",8,8.8,1400,4,"#1d3557","#ffd166"],
  ["Bellmother's Herald",8,11.2,1800,4,"#6a040f","#ffba08"],
  ["MOTHER OF NINE BELLS",8,128.0,15000,4,"#370617","#ffba08"],
  ["Wandering Festival Eel",4,3.3,275,3,"#2a9d8f","#e9c46a"],["Last Light Ledgerfish",3,2.9,230,2,"#e9c46a","#264653"],
  ["Dawn Tide Anglerfish",6,4.9,720,3,"#774936","#ffd166"],
];

export const FISH = RAW_FISH.map(([name, pool, kg, coins, rarity, body, fin], i) => ({
  id: i, name, pool, kg, coins, rarity, body, fin,
  fight: 0.55 + rarity * 0.34 + Math.min(1.4, kg / 30),
  boss: kg >= 30,
}));

export const BOSSES = FISH.filter((f) => f.boss);
export const RARITY = ["COMMON", "FINE", "RARE", "EPIC", "LEGENDARY"];
export const RARITY_COLOR = ["#cfe3ea", "#8ee6a0", "#6ec6ff", "#d18cff", "#ffd166"];

export const SHOP = [
  { id: "rod2", name: "Bamboo Festival Rod", price: 180, desc: "Reel +25%, tension forgiving" },
  { id: "rod3", name: "Nine-Bell Carbon Rod", price: 650, desc: "Reel +55%, boss-ready" },
  { id: "bait", name: "Glowworm Bait ×10", price: 60, desc: "Bites 2× faster, rarer fish" },
  { id: "lantern", name: "Storm Lantern", price: 240, desc: "Night pools glow: +15% prices" },
  { id: "line", name: "Silksteel Line", price: 420, desc: "Tension limit +30" },
  { id: "boat", name: "Market Boat Deck", price: 900, desc: "Day lasts +60s, hold +20 fish" },
];

export const QUESTS = [
  { text: "Day 1 target: sell 300 coins of fish", goal: 300 },
  { text: "Day 2 target: sell 900 coins of fish", goal: 900 },
  { text: "Day 3 target: sell 2,200 coins — a boss pays it alone", goal: 2200 },
];
