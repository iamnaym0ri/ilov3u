// Whisper grid's cards: 434 short, concrete, cute nouns, written for this
// app (an original list: no card game's word list was copied). Up to nine letters, so each fits on a
// card at 375 pt. Things you can picture, pet, eat, wear, hold or visit.
export const NOUNS = "acorn alpaca anchor angel ant apple apron attic backpack bagel bakery ball balloon bamboo banana bandage barn basket bat bathtub beach beanie bear beaver bed bee bell bench bike biscuit blanket blossom boat boba book boot bow bowl box bracelet bread bridge broom brush bubble bucket bun bunny bus butter butterfly button cabin cactus cake camel camera campfire candle candy cape car carousel carrot castle cat cave chair cheese chef cherry chick chimney chipmunk circus clock cloud clover clown cocoa coconut coffee coin comb comet compass confetti cookie coral corn cottage cow crab cradle crayon crown crystal cup cupcake curtain cushion daisy deer desert diamond diary dice dimple dino dog doll dolphin domino donut door dove dragon drum duck duckling dumpling egg elephant envelope eraser fairy farm farmer fawn feather fence fern firefly firework fish flamingo flower flute forest fork fountain fox freckle frog frost garden gate gem ghost gift giraffe glasses glitter globe glove goat goldfish goose grape guitar halo hammock hamster harp hat heart hedgehog helmet hen hippo honey honeycomb hoodie horse horseshoe house iceberg icicle igloo island ivy jacket jam jar jelly jellyfish kangaroo kettle key king kite kitten kiwi knight koala ladder ladybug lake lamb lamp lantern lavender leaf lemon library lily lion lipstick llama lock locket lollipop lotus macaron magnet mailbox mango map maple marble mask meadow medal melon mermaid milk mint mirror mitten mochi mole monkey moon moose moss moth mountain mouse muffin mug mushroom necklace needle nest ninja noodle nose notebook oasis ocean octopus otter oven owl oyster pajamas palace palm pancake panda park parrot passport paw pea peach peacock peanut pear pearl pebble pencil penguin perfume petal phone photo piano pickle pie pig piglet pillow pinecone pinwheel pirate pizza plane planet plum plushie pond pony popcorn poppy popsicle postcard potato pretzel prince princess pudding puddle puffin pumpkin puppy purse puzzle queen quilt raccoon radio radish rain rainbow raincoat ramen ribbon rice ring river robin robot rocket rose sand sandbox scarf scissors scooter seahorse seal seashell seed seesaw sheep shell shrimp skates sled slide slipper sloth snail snow snowflake snowman soap sock sofa soup sparkle sparrow sponge spool spoon sprinkle sprout squid squirrel stamp star starfish sticker stone suitcase sun sundae sunflower sunset sushi swan sweater swing tadpole tail tea teacup teapot teddy tent thimble thread thunder tiara ticket tiger toad toast toaster toe torch tornado towel tower tractor train treasure tree treehouse trophy trumpet tulip turtle umbrella unicorn vine violin volcano waffle wagon walrus wand watch waterfall wave whale whisk whisker whistle willow windmill window wing wishbone witch wizard wolf worm yarn yoyo zebra zipper zoo".split(" ");

/**
 * The compound cards and the words they're made of: a clue can't be one of these parts (or its
 * plural or another form), so "cup" or "cakes" give cupcake away. Only these: a card that merely
 * spells two words by chance (mon·key, gar·den, kit·ten) keeps every clue fair.
 */
export const PARTS = {
  backpack: ["back", "pack"],
  bathtub: ["bath", "tub"],
  butterfly: ["butter", "fly"],
  campfire: ["camp", "fire"],
  coconut: ["coco", "nut"],
  cupcake: ["cup", "cake"],
  firefly: ["fire", "fly"],
  firework: ["fire", "work"],
  goldfish: ["gold", "fish"],
  hedgehog: ["hedge", "hog"],
  honeycomb: ["honey", "comb"],
  horseshoe: ["horse", "shoe"],
  iceberg: ["ice", "berg"],
  jellyfish: ["jelly", "fish"],
  ladybug: ["lady", "bug"],
  lipstick: ["lip", "stick"],
  mailbox: ["mail", "box"],
  necklace: ["neck", "lace"],
  notebook: ["note", "book"],
  pancake: ["pan", "cake"],
  passport: ["pass", "port"],
  peanut: ["pea", "nut"],
  pinecone: ["pine", "cone"],
  pinwheel: ["pin", "wheel"],
  popcorn: ["pop", "corn"],
  postcard: ["post", "card"],
  rainbow: ["rain", "bow"],
  raincoat: ["rain", "coat"],
  sandbox: ["sand", "box"],
  seahorse: ["sea", "horse"],
  seashell: ["sea", "shell"],
  seesaw: ["see", "saw"],
  snowflake: ["snow", "flake"],
  snowman: ["snow", "man"],
  starfish: ["star", "fish"],
  suitcase: ["suit", "case"],
  sunflower: ["sun", "flower"],
  sunset: ["sun", "set"],
  teacup: ["tea", "cup"],
  teapot: ["tea", "pot"],
  treehouse: ["tree", "house"],
  waterfall: ["water", "fall"],
  windmill: ["wind", "mill"],
  wishbone: ["wish", "bone"],
};

/**
 * Other forms of a few cards that the general rules leave alone (short words, where most endings
 * are chance: "poppy" isn't "pop"): a clue can't be one of these either.
 */
export const FORMS = {
  sun: ["sunny", "sunnier", "sunniest"],
  owl: ["owlet", "owlets"],
  pig: ["piglet", "piglets", "piggy", "piggie", "piggies"],
  piglet: ["pig", "pigs", "piggy", "piggie", "piggies"],
  dog: ["doggy", "doggie", "doggies"],
  cat: ["catty", "kitty", "kitties"],
  kitten: ["kitty", "kitties"],
  puppy: ["pup", "pups"],
  egg: ["eggy"],
  fox: ["foxy"],
  ice: ["icy", "iced", "icing"],
  jam: ["jammy"],
  box: ["boxy"],
  cup: ["cupful", "cupfuls"],
  bed: ["bedding"],
  duckling: ["duck", "ducks", "ducky"],
};

/** Everyday words that only look like a card's form or part by chance: always fair as clues. */
export const FAIR = new Set("bean beans belly bellies brace braces butte buttes caper capers clove cloves cook cooks corner corners plummet plummets plummeted".split(" "));
