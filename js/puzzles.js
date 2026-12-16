// Puzzle bank: a clue and its answer. Answers use letters and spaces only.
// Add, edit or remove freely; ids just need to be unique.

export const PUZZLES = [
  { id: 'tutorial', clue: 'Something you wear in the snow', answer: 'SNOW BOOTS' },

  // Things you wear
  { id: 'w1', clue: 'Keeps your hands warm', answer: 'WOOLLY MITTENS' },
  { id: 'w2', clue: 'Worn to a fancy dinner', answer: 'BOW TIE' },
  { id: 'w3', clue: 'Summer footwear', answer: 'FLIP FLOPS' },
  { id: 'w4', clue: 'Worn at the beach', answer: 'SWIM TRUNKS' },
  { id: 'w5', clue: 'Cozy holiday sweater', answer: 'UGLY CHRISTMAS SWEATER' },
  { id: 'w6', clue: 'Keeps the sun out of your eyes', answer: 'BASEBALL CAP' },
  { id: 'w7', clue: 'Worn to bed', answer: 'FLANNEL PAJAMAS' },
  { id: 'w8', clue: 'Keeps you dry in a storm', answer: 'RAIN COAT' },

  // Food & drink
  { id: 'f1', clue: 'A breakfast favorite', answer: 'PANCAKES AND SYRUP' },
  { id: 'f2', clue: 'Eaten at the movies', answer: 'BUTTERED POPCORN' },
  { id: 'f3', clue: 'A lunchbox classic', answer: 'PEANUT BUTTER SANDWICH' },
  { id: 'f4', clue: 'Cold treat on a hot day', answer: 'ICE CREAM CONE' },
  { id: 'f5', clue: 'Toasted over a campfire', answer: 'MARSHMALLOWS' },
  { id: 'f6', clue: 'Friday night takeout', answer: 'PEPPERONI PIZZA' },
  { id: 'f7', clue: 'Birthday party dessert', answer: 'CHOCOLATE CAKE' },
  { id: 'f8', clue: 'Served at a ballpark', answer: 'HOT DOGS' },
  { id: 'f9', clue: 'Warm drink on a cold day', answer: 'HOT COCOA' },
  { id: 'f10', clue: 'Thanksgiving side dish', answer: 'MASHED POTATOES' },
  { id: 'f11', clue: 'Sweet summer fruit', answer: 'WATERMELON SLICE' },
  { id: 'f12', clue: 'Morning pick me up', answer: 'CUP OF COFFEE' },
  { id: 'f13', clue: 'Sold at a county fair', answer: 'COTTON CANDY' },
  { id: 'f14', clue: 'Made with lettuce and dressing', answer: 'GARDEN SALAD' },

  // Around the house
  { id: 'h1', clue: 'Found in the kitchen', answer: 'FRYING PAN' },
  { id: 'h2', clue: 'Where you watch TV', answer: 'LIVING ROOM' },
  { id: 'h3', clue: 'Wakes you up', answer: 'ALARM CLOCK' },
  { id: 'h4', clue: 'Keeps food cold', answer: 'REFRIGERATOR' },
  { id: 'h5', clue: 'You sleep on it', answer: 'FEATHER PILLOW' },
  { id: 'h6', clue: 'Used to clean floors', answer: 'VACUUM CLEANER' },
  { id: 'h7', clue: 'Changes the channel', answer: 'REMOTE CONTROL' },
  { id: 'h8', clue: 'Hangs over the dining table', answer: 'CHANDELIER' },
  { id: 'h9', clue: 'Found in the garage', answer: 'LAWN MOWER' },

  // Places
  { id: 'p1', clue: 'Where you see animals', answer: 'PETTING ZOO' },
  { id: 'p2', clue: 'Fun place with rides', answer: 'AMUSEMENT PARK' },
  { id: 'p3', clue: 'Where you borrow books', answer: 'PUBLIC LIBRARY' },
  { id: 'p4', clue: 'Place to catch a flight', answer: 'AIRPORT TERMINAL' },
  { id: 'p5', clue: 'Sandy vacation spot', answer: 'TROPICAL BEACH' },
  { id: 'p6', clue: 'Where you buy groceries', answer: 'SUPERMARKET' },
  { id: 'p7', clue: 'Big apple landmark', answer: 'TIMES SQUARE' },
  { id: 'p8', clue: 'Where you play ball', answer: 'BASEBALL FIELD' },
  { id: 'p9', clue: 'Place to go camping', answer: 'NATIONAL PARK' },

  // Animals
  { id: 'a1', clue: 'King of the jungle', answer: 'THE LION' },
  { id: 'a2', clue: 'Hops around Australia', answer: 'KANGAROO' },
  { id: 'a3', clue: 'Lives in a pond', answer: 'GREEN FROG' },
  { id: 'a4', clue: 'Man’s best friend', answer: 'GOLDEN RETRIEVER' },
  { id: 'a5', clue: 'Black and white bear', answer: 'GIANT PANDA' },
  { id: 'a6', clue: 'Tallest animal', answer: 'GIRAFFE' },
  { id: 'a7', clue: 'Slow moving reptile', answer: 'SEA TURTLE' },
  { id: 'a8', clue: 'Sings in the morning', answer: 'BLUE BIRD' },
  { id: 'a9', clue: 'Swims with eight arms', answer: 'OCTOPUS' },

  // Sayings
  { id: 's1', clue: 'Something lucky', answer: 'FOUR LEAF CLOVER' },
  { id: 's2', clue: 'When it rains a lot', answer: 'CATS AND DOGS' },
  { id: 's3', clue: 'Very easy', answer: 'PIECE OF CAKE' },
  { id: 's4', clue: 'Go to sleep', answer: 'HIT THE HAY' },
  { id: 's5', clue: 'Good luck wish for actors', answer: 'BREAK A LEG' },
  { id: 's6', clue: 'Give away the secret', answer: 'SPILL THE BEANS' },
  { id: 's7', clue: 'Rarely happens', answer: 'ONCE IN A BLUE MOON' },
  { id: 's8', clue: 'Feeling a little sick', answer: 'UNDER THE WEATHER' },
  { id: 's9', clue: 'Exactly right', answer: 'HIT THE NAIL ON THE HEAD' },
  { id: 's10', clue: 'Said when someone shows up late', answer: 'BETTER LATE THAN NEVER' },

  // Things & activities
  { id: 't1', clue: 'Fun in the snow', answer: 'BUILDING A SNOWMAN' },
  { id: 't2', clue: 'A summer activity', answer: 'GOING FISHING' },
  { id: 't3', clue: 'Family game night', answer: 'BOARD GAMES' },
  { id: 't4', clue: 'Seen in the night sky', answer: 'SHOOTING STAR' },
  { id: 't5', clue: 'Played in the backyard', answer: 'HIDE AND SEEK' },
  { id: 't6', clue: 'Fourth of July', answer: 'FIREWORKS SHOW' },
  { id: 't7', clue: 'Carved at Halloween', answer: 'JACK O LANTERN' },
  { id: 't8', clue: 'Seen after a storm', answer: 'RAINBOW' },
  { id: 't9', clue: 'Ride it on the sidewalk', answer: 'SKATEBOARD' },
  { id: 't10', clue: 'Found in a toolbox', answer: 'SCREWDRIVER' },
  { id: 't11', clue: 'Played on a piano', answer: 'MOONLIGHT SONATA' },
  { id: 't12', clue: 'Read at bedtime', answer: 'FAIRY TALE' },
  { id: 't13', clue: 'Sent on a birthday', answer: 'GREETING CARD' },
  { id: 't14', clue: 'You blow them out', answer: 'BIRTHDAY CANDLES' },
  { id: 't15', clue: 'A winter holiday tradition', answer: 'DECORATING THE TREE' },
  { id: 't16', clue: 'Used to take pictures', answer: 'DIGITAL CAMERA' },
  { id: 't17', clue: 'Fun on a windy day', answer: 'FLYING A KITE' },
  { id: 't18', clue: 'Found at the beach', answer: 'SAND CASTLE' },
  { id: 't19', clue: 'A rainy day pastime', answer: 'JIGSAW PUZZLE' },
  { id: 't20', clue: 'Done in a hammock', answer: 'TAKING A NAP' },
];
