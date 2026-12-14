/** Ready-made word lists for the maker page. */
export interface Start {
  name: string;
  title: string;
  words: string;
}

export const starts: Start[] = [
  { name: 'Family names', title: 'Our family', words: 'Grandma, Grandpa, Rose, Jack, Emma, Oliver, Lily, Noah' },
  { name: 'Birthday', title: 'Happy birthday', words: 'Birthday, Cake, Candles, Balloon, Party, Gift, Wish, Friends' },
  { name: 'Christmas', title: 'Merry Christmas', words: 'Christmas, Star, Holly, Carol, Candle, Snow, Stocking, Robin' },
  { name: 'Garden', title: 'In the garden', words: 'Tulip, Daisy, Rose, Robin, Butterfly, Tomato, Spade, Sunshine' },
  { name: 'Animals', title: 'Animals', words: 'Rabbit, Horse, Squirrel, Duck, Kitten, Puppy, Owl, Hedgehog' },
  { name: 'Thank you', title: 'Thank you', words: 'Thank you, Kind, Helpful, Smile, Friend, Sunshine, Care, Hug' },
];
