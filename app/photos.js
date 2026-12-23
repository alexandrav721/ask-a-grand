/* Placeholder photos (Unsplash License), matched by eye on 17 Dec 2026. Not real users. */
window.PHOTO_MAP = {
 "rose": {
  "photo": "../img/p5.jpg",
  "credit": {
   "by": "Centre for Ageing Better",
   "url": "https://unsplash.com/photos/a-laughing-woman-in-a-jumpsuit-holds-a-red-book-IM67F74vMx0"
  }
 },
 "walter": {
  "photo": "../img/p12.jpg",
  "credit": {
   "by": "Vitaly Gariev",
   "url": "https://unsplash.com/photos/elderly-man-smiling-while-using-a-tablet-on-couch-lxwUal2xjHk"
  }
 },
 "mae": {
  "photo": "../img/p8.jpg",
  "credit": {
   "by": "Centre for Ageing Better",
   "url": "https://unsplash.com/photos/three-seniors-talking-and-smiling-together-GJaWV0YoBeU"
  }
 },
 "luis": {
  "photo": "../img/p14.jpg",
  "credit": {
   "by": "Prasoon Srivastav",
   "url": "https://unsplash.com/photos/an-elderly-man-pouring-tea-from-a-pot-uj_SiJ9LzF4"
  }
 },
 "harriet": {
  "photo": "../img/p7.jpg",
  "credit": {
   "by": "Centre for Ageing Better",
   "url": "https://unsplash.com/photos/elderly-woman-smiling-in-a-room-filled-with-clothes-UZCqtOcY8b4"
  }
 },
 "gene": {
  "photo": "../img/p16.jpg",
  "credit": {
   "by": "Annie Spratt",
   "url": "https://unsplash.com/photos/an-older-man-and-a-young-child-sitting-at-a-table-1zGoJydy0DM"
  }
 },
 "yoko": {
  "photo": "../img/p17.jpg",
  "credit": {
   "by": "DOKYUNG KIM",
   "url": "https://unsplash.com/photos/grandmother-holding-a-baby-wearing-an-orange-hat-WUqkIwnok9A"
  }
 },
 "dolores": {
  "photo": "../img/p19.jpg",
  "credit": {
   "by": "Eduardo Barrios",
   "url": "https://unsplash.com/photos/an-old-woman-giving-a-thumbs-up-sign-pri_qdvCxTc"
  }
 },
 "frank": {
  "photo": "../img/p22.jpg",
  "credit": {
   "by": "Jeferson Santu",
   "url": "https://unsplash.com/photos/grandfather-lovingly-holds-his-adorable-grandchild-vh8T3QwFPkk"
  }
 },
 "grace": {
  "photo": "../img/p3.jpg",
  "credit": {
   "by": "Ladislav Stercell",
   "url": "https://unsplash.com/photos/a-woman-and-a-little-girl-sitting-on-a-couch-ypCNCnt6wu8"
  }
 },
 "samuel": {
  "photo": "../img/p15.jpg",
  "credit": {
   "by": "Pauline Bernard",
   "url": "https://unsplash.com/photos/vB1K-7cUaoc"
  }
 },
 "ines": {
  "photo": "../img/p21.jpg",
  "credit": {
   "by": "David Cayeros",
   "url": "https://unsplash.com/photos/_X8JFF_w5AU"
  }
 }
};
window.SCENE_PHOTOS = {
 "reading": {
  "photo": "../img/p1.jpg",
  "credit": {
   "by": "Vitaly Gariev",
   "url": "https://unsplash.com/photos/grandfather-and-grandson-reading-a-book-together-on-couch-eZGLwvgZ09w"
  }
 },
 "cooking": {
  "photo": "../img/p2.jpg",
  "credit": {
   "by": "Land O'Lakes, Inc.",
   "url": "https://unsplash.com/photos/grandfather-and-grandchildren-prepare-food-in-kitchen-pazs-Hi5mf8"
  }
 },
 "knitting": {
  "photo": "../img/p9.jpg",
  "credit": {
   "by": "Age Cymru",
   "url": "https://unsplash.com/photos/elderly-woman-knitting-in-a-wheelchair-with-a-soft-smile-vEbfPVpp_jE"
  }
 },
 "tablet": {
  "photo": "../img/p11.jpg",
  "credit": {
   "by": "Vitaly Gariev",
   "url": "https://unsplash.com/photos/grandfather-and-grandson-looking-at-a-tablet-together-QJVk5Wzl6s8"
  }
 },
 "garden": {
  "photo": "../img/p6.jpg",
  "credit": {
   "by": "Centre for Ageing Better",
   "url": "https://unsplash.com/photos/14zJoKPpA7g"
  }
 },
 "group": {
  "photo": "../img/p8.jpg",
  "credit": {
   "by": "Centre for Ageing Better",
   "url": "https://unsplash.com/photos/three-seniors-talking-and-smiling-together-GJaWV0YoBeU"
  }
 },
 "tea": {
  "photo": "../img/p14.jpg",
  "credit": {
   "by": "Prasoon Srivastav",
   "url": "https://unsplash.com/photos/an-elderly-man-pouring-tea-from-a-pot-uj_SiJ9LzF4"
  }
 },
 "mending": {
  "photo": "../img/p7.jpg",
  "credit": {
   "by": "Centre for Ageing Better",
   "url": "https://unsplash.com/photos/elderly-woman-smiling-in-a-room-filled-with-clothes-UZCqtOcY8b4"
  }
 }
};
var POS={rose:"50% 25%",mae:"30% 30%",walter:"50% 30%",gene:"30% 40%",frank:"70% 35%",harriet:"50% 30%",samuel:"40% 40%",yoko:"35% 35%"};
SAMPLE_GRANDS.forEach(function(g){var p=PHOTO_MAP[g.id]; if(p){g.photo=p.photo; g.credit=p.credit; g.pos=POS[g.id]||"";}});
