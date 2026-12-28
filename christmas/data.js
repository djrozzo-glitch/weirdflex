// Curated Christmas episodes. Each episode is [season, episode, title, optional description].
window.SHOWS = [
 {id:'friends',title:'Friends',year:1994,description:'The one with all the holiday episodes.',episodes:[[2,9,'The One with Phoebe’s Dad'],[3,10,'The One Where Rachel Quits'],[4,10,'The One with the Girl from Poughkeepsie'],[5,10,'The One with the Inappropriate Sister'],[6,10,'The One with the Routine','New Year’s Eve crossover'],[7,10,'The One with the Holiday Armadillo'],[8,11,'The One with Ross’s Step Forward'],[9,10,'The One with Christmas in Tulsa']]},
 {id:'the-office',title:'The Office (US)',year:2005,description:'A very Dunder Mifflin Christmas.',episodes:[[2,10,'Christmas Party'],[3,10,'A Benihana Christmas'],[5,11,'Moroccan Christmas'],[6,13,'Secret Santa'],[7,11,'Classy Christmas'],[8,10,'Christmas Wishes'],[9,9,'Dwight Christmas']]},
 {id:'himym',title:'How I Met Your Mother',year:2005,description:'Suit up. It’s Christmas.',episodes:[[2,11,'How Lily Stole Christmas'],[4,11,'Little Minnesota'],[6,12,'False Positive'],[7,12,'Symphony of Illumination'],[8,10,'The Over-Correction'],[8,11,'The Final Page (Part One)'],[8,12,'The Final Page (Part Two)']]},
 {id:'big-bang',title:'The Big Bang Theory',year:2007,description:'Holiday science and social awkwardness.',episodes:[[2,11,'The Bath Item Gift Hypothesis'],[3,11,'The Maternal Congruence'],[6,11,'The Santa Simulation'],[7,11,'The Cooper Extraction'],[8,11,'The Clean Room Infiltration'],[10,12,'The Holiday Summation']]},
 {id:'modern-family',title:'Modern Family',year:2009,description:'All families are a little festive and chaotic.',episodes:[[1,10,'Undeck the Halls'],[3,10,'Express Christmas'],[5,10,'The Old Man & the Tree'],[7,9,'White Christmas'],[10,10,'Stuck in a Moment'],[11,9,'The Last Christmas']]},
 {id:'brooklyn99',title:'Brooklyn Nine-Nine',year:2013,description:'Nine-Nine! Holiday edition.',episodes:[[1,11,'Christmas'],[2,10,'The Pontiac Bandit Returns'],[3,10,'Yippie Kayak'],[4,10,'Captain Latvia']]},
 {id:'simpsons',title:'The Simpsons',year:1989,description:'Holiday hijinks in Springfield.',episodes:[[1,1,'Simpsons Roasting on an Open Fire'],[7,11,'Marge Be Not Proud'],[9,10,'Miracle on Evergreen Terrace'],[11,9,'Grift of the Magi'],[12,8,'Skinner’s Sense of Snow'],[15,7,'’Tis the Fifteenth Season'],[17,9,'Simpsons Christmas Stories'],[18,9,'Kill Gil, Volumes I & II'],[23,9,'Holidays of Future Passed'],[25,8,'White Christmas Blues'],[26,9,'I Won’t Be Home for Christmas'],[28,10,'The Nightmare After Krustmas'],[32,10,'A Springfield Summer Christmas for Christmas']]},
 {id:'community',title:'Community',year:2009,description:'Greendale gets festive.',episodes:[[1,12,'Comparative Religion'],[2,11,'Abed’s Uncontrollable Christmas'],[3,10,'Regional Holiday Music'],[4,10,'Intro to Knots']]},
 {id:'new-girl',title:'New Girl',year:2011,description:'The loft is full of holiday feelings.',episodes:[[1,9,'The 23rd'],[2,11,'Santa'],[4,11,'LAXmas'],[6,10,'Christmas Eve Eve']]},
 {id:'parks-rec',title:'Parks and Recreation',year:2009,description:'Pawnee brings the holiday spirit.',episodes:[[2,12,'Christmas Scandal'],[4,10,'Citizen Knope']]},
 {id:'30rock',title:'30 Rock',year:2006,description:'A chaotic holiday at TGS.',episodes:[[2,9,'Ludachristmas'],[3,6,'Christmas Special'],[4,8,'Secret Santa'],[5,10,'Christmas Attack Zone']]},
 {id:'seinfeld',title:'Seinfeld',year:1989,description:'A Festivus for the rest of us.',episodes:[[9,10,'The Strike','Festivus special']]},
 {id:'schitts-creek',title:'Schitt’s Creek',year:2015,description:'A Rose family Christmas.',episodes:[[4,13,'Merry Christmas, Johnny Rose','Christmas special']]},
 {id:'ted-lasso',title:'Ted Lasso',year:2020,description:'Believe in a little Christmas magic.',episodes:[[2,4,'Carol of the Bells']]},
 {id:'doctor-who',title:'Doctor Who (2005)',year:2005,description:'Christmas across time and space.',episodes:[[2,0,'The Christmas Invasion','2005 Christmas special'],[3,0,'The Runaway Bride','2006 Christmas special'],[4,0,'Voyage of the Damned','2007 Christmas special'],[5,0,'The Next Doctor','2008 Christmas special'],[6,0,'The End of Time, Part One','2009 Christmas special'],[7,0,'A Christmas Carol','2010 Christmas special'],[8,0,'The Doctor, the Widow and the Wardrobe','2011 Christmas special'],[9,0,'The Snowmen','2012 Christmas special'],[10,0,'The Time of the Doctor','2013 Christmas special'],[11,0,'Last Christmas','2014 Christmas special'],[12,0,'The Husbands of River Song','2015 Christmas special'],[13,0,'The Return of Doctor Mysterio','2016 Christmas special'],[14,0,'Twice Upon a Time','2017 Christmas special'],[15,0,'The Church on Ruby Road','2023 Christmas special'],[16,0,'Joy to the World','2024 Christmas special']]},
 {id:'futurama',title:'Futurama',year:1999,description:'Xmas in the future.',episodes:[[2,8,'Xmas Story'],[3,3,'A Tale of Two Santas'],[6,13,'The Futurama Holiday Spectacular']]},
 {id:'bob-burgers',title:'Bob’s Burgers',year:2011,description:'Belcher family holiday traditions.',episodes:[[3,9,'God Rest Ye Merry Gentle-Mannequins'],[4,8,'Christmas in the Car'],[5,6,'Father of the Bob'],[6,5,'Nice-Capades'],[7,7,'The Last Gingerbread House on the Left'],[8,6,'The Bleakening (Part 1)'],[8,7,'The Bleakening (Part 2)'],[9,10,'Better Off Sled'],[10,10,'Have Yourself a Maily Linda Christmas'],[11,10,'Yachty or Nice'],[12,10,'Gene’s Christmas Break'],[13,10,'The Plight Before Christmas']]},
 {id:'always-sunny',title:'It’s Always Sunny in Philadelphia',year:2005,description:'The gang ruins Christmas.',episodes:[[6,13,'A Very Sunny Christmas','Standalone holiday special; numbering may vary']]},
 {id:'south-park',title:'South Park',year:1997,description:'A very South Park Christmas.',episodes:[[1,9,'Mr. Hankey, the Christmas Poo'],[2,16,'Merry Christmas, Charlie Manson!'],[3,15,'Mr. Hankey’s Christmas Classics'],[4,17,'A Very Crappy Christmas'],[6,17,'Red Sleigh Down'],[8,14,'Woodland Critter Christmas'],[23,10,'Christmas Snow']]},
 {id:'scrubs',title:'Scrubs',year:2001,description:'Christmas at Sacred Heart.',episodes:[[1,11,'My Own Personal Jesus'],[4,12,'My Best Moment']]},
 {id:'frasier',title:'Frasier',year:1993,description:'High-brow festive disaster.',episodes:[[1,12,'Miracle on Third or Fourth Street'],[3,9,'Perspectives on Christmas'],[6,10,'Merry Christmas, Mrs. Moskowitz'],[7,11,'The Fight Before Christmas'],[8,8,'Mary Christmas'],[10,10,'We Two Kings'],[11,11,'High Holidays']]}
];
window.SHOWS.push(...[
  {
    "id": "lilo-stitch",
    "title": "Lilo & Stitch: The Series",
    "year": 2003,
    "description": "A Hawaiian Christmas experiment.",
    "episodes": [
      [
        1,
        21,
        "Topper"
      ]
    ]
  },
  {
    "id": "kim-possible",
    "title": "Kim Possible",
    "year": 2002,
    "description": "Saving Christmas.",
    "episodes": [
      [
        2,
        16,
        "A Very Possible Christmas",
        "Disney+ numbering may differ (S2 E13)."
      ]
    ]
  },
  {
    "id": "phineas-ferb",
    "title": "Phineas and Ferb",
    "year": 2007,
    "description": "Holiday inventions.",
    "episodes": [
      [
        2,
        22,
        "Phineas and Ferb Christmas Vacation",
        "Streaming numbering may vary."
      ],
      [
        3,
        17,
        "A Phineas and Ferb Family Christmas"
      ]
    ]
  },
  {
    "id": "ducktales",
    "title": "DuckTales",
    "year": 2017,
    "description": "Christmas adventures in Duckburg.",
    "episodes": [
      [
        2,
        6,
        "Last Christmas!"
      ]
    ]
  },
  {
    "id": "big-hero-6",
    "title": "Big Hero 6: The Series",
    "year": 2017,
    "description": "A festive adventure in San Fransokyo.",
    "episodes": [
      [
        2,
        18,
        "The Present"
      ]
    ]
  }
]);

window.SHOWS.push(...[
  {
    "id": "toradora",
    "title": "Toradora!",
    "year": 2008,
    "description": "A bittersweet school Christmas.",
    "episodes": [
      [
        1,
        17,
        "Mercury Retrogrades at Christmas"
      ],
      [
        1,
        18,
        "Under the Fir Tree"
      ],
      [
        1,
        19,
        "Christmas Eve Festival"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "k-on",
    "title": "K-On!",
    "year": 2009,
    "description": "A holiday with the light music club.",
    "episodes": [
      [
        1,
        7,
        "Christmas!"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "mha",
    "title": "My Hero Academia",
    "year": 2016,
    "description": "Christmas at U.A.",
    "episodes": [
      [
        5,
        13,
        "Have a Merry Christmas!",
        "Overall episode 101."
      ]
    ],
    "category": "anime"
  },
  {
    "id": "sao",
    "title": "Sword Art Online",
    "year": 2012,
    "description": "A Christmas quest in Aincrad.",
    "episodes": [
      [
        1,
        3,
        "The Red-Nosed Reindeer"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "cardcaptor",
    "title": "Cardcaptor Sakura",
    "year": 1998,
    "description": "A magical Christmas.",
    "episodes": [
      [
        1,
        35,
        "Sakura's Wonderful Christmas",
        "Overall episode 35."
      ]
    ],
    "category": "anime"
  },
  {
    "id": "komi",
    "title": "Komi Can't Communicate",
    "year": 2021,
    "description": "A festive gathering with friends.",
    "episodes": [
      [
        2,
        4,
        "It's Just a Merry Christmas",
        "Overall episode 16."
      ]
    ],
    "category": "anime"
  },
  {
    "id": "dragon-maid",
    "title": "Miss Kobayashi's Dragon Maid",
    "year": 2017,
    "description": "A festive performance.",
    "episodes": [
      [
        1,
        10,
        "Troupe Dragon, On Stage! (They Had a Troupe Name, Huh)"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "laid-back-camp",
    "title": "Laid-Back Camp",
    "year": 2018,
    "description": "Christmas camping.",
    "episodes": [
      [
        1,
        11,
        "Christmas Camp!"
      ],
      [
        1,
        12,
        "Mount Fuji and the Laid-Back Camp Girls"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "lucky-star",
    "title": "Lucky Star",
    "year": 2007,
    "description": "Different ways to celebrate.",
    "episodes": [
      [
        1,
        11,
        "Various Ways to Spend Christmas Eve"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "azumanga",
    "title": "Azumanga Daioh",
    "year": 2002,
    "description": "School friends at Christmas.",
    "episodes": [
      [
        1,
        17,
        "Christmas"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "aggretsuko",
    "title": "Aggretsuko",
    "year": 2018,
    "description": "A heavy-metal holiday.",
    "episodes": [
      [
        1,
        0,
        "We Wish You a Metal Christmas",
        "2018 standalone special."
      ]
    ],
    "category": "anime"
  },
  {
    "id": "pokemon",
    "title": "Pokémon",
    "year": 1997,
    "description": "Pokémon holiday adventures.",
    "episodes": [
      [
        1,
        0,
        "Holiday Hi-Jynx",
        "Original series special; numbering varies."
      ],
      [
        1,
        0,
        "Christmas Night",
        "Pikachu's Winter Vacation short."
      ],
      [
        3,
        0,
        "Stantler's Little Helpers",
        "Johto holiday episode; numbering varies."
      ]
    ],
    "category": "anime"
  },
  {
    "id": "fairy-tail",
    "title": "Fairy Tail",
    "year": 2009,
    "description": "A guild Christmas party.",
    "episodes": [
      [
        1,
        0,
        "Fairies' Christmas",
        "2016 OVA, often listed as OVA 9."
      ]
    ],
    "category": "anime"
  },
  {
    "id": "gintama",
    "title": "Gintama",
    "year": 2006,
    "description": "Santa chaos in Edo.",
    "episodes": [
      [
        1,
        37,
        "People Who Say That Santa Doesn't Really Exist Actually Want to Believe in Him",
        "Overall episode 37."
      ]
    ],
    "category": "anime"
  },
  {
    "id": "digimon",
    "title": "Digimon Adventure 02",
    "year": 2000,
    "description": "A Christmas reunion.",
    "episodes": [
      [
        1,
        38,
        "A Very Digi-Christmas"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "kimi-ni-todoke",
    "title": "Kimi ni Todoke: From Me to You",
    "year": 2009,
    "description": "A Christmas with classmates.",
    "episodes": [
      [
        1,
        22,
        "Christmas"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "umaru",
    "title": "Himouto! Umaru-chan",
    "year": 2015,
    "description": "Holiday life at home.",
    "episodes": [
      [
        1,
        8,
        "Umaru and Christmas and New Year's"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "rent-a-girlfriend",
    "title": "Rent-a-Girlfriend",
    "year": 2020,
    "description": "A complicated Christmas date.",
    "episodes": [
      [
        1,
        8,
        "Christmas and Girlfriend"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "buddy-daddies",
    "title": "Buddy Daddies",
    "year": 2023,
    "description": "An unexpected Christmas encounter.",
    "episodes": [
      [
        1,
        1,
        "Piece of Cake"
      ]
    ],
    "category": "anime"
  },
  {
    "id": "ghost-hunt",
    "title": "Ghost Hunt",
    "year": 2006,
    "description": "A supernatural Christmas mystery.",
    "episodes": [
      [
        1,
        11,
        "Silent Christmas, Part 1"
      ],
      [
        1,
        12,
        "Silent Christmas, Part 2"
      ]
    ],
    "category": "anime"
  }
]);

window.SHOWS.push({id:'castle',title:'Castle',year:2009,description:'Christmas mysteries with Castle and Beckett.',episodes:[[5,9,'Secret Santa'],[7,10,'Bad Santa']]});
