/* Ask a Grand — catalog and sample data.
   Every sample Grand below is FICTIONAL. Photos are free Unsplash placeholders
   of real people (credited in CREDITS.md); they are not users and did not endorse Ask a Grand. */

window.SERVICES = [
  { id: "stories",  name: "Storytelling & read-alouds", short: "Stories",   suggested: 20, blurb: "Bedtime stories, family history, tales from 'back then'." },
  { id: "recipes",  name: "Family recipes & cooking",   short: "Recipes",   suggested: 20, blurb: "Learn the dish nobody wrote down." },
  { id: "homework", name: "Homework help & tutoring",   short: "Homework",  suggested: 25, blurb: "Reading, math, spelling, patience." },
  { id: "mending",  name: "Sewing & mending",           short: "Mending",   suggested: 18, blurb: "Hems, buttons, patches, and how to do it yourself." },
  { id: "crafts",   name: "Knitting & crafts",          short: "Crafts",    suggested: 18, blurb: "Knitting, crochet, quilting, origami." },
  { id: "garden",   name: "Garden & plant advice",      short: "Garden",    suggested: 18, blurb: "Tomatoes, roses, and what's eating your basil." },
  { id: "fixit",    name: "Fix-it know-how",            short: "Fix-it",    suggested: 20, blurb: "Talk you through the leaky tap or the wobbly chair." },
  { id: "language", name: "Language practice",          short: "Languages", suggested: 20, blurb: "Conversation in the language your family spoke." },
  { id: "career",   name: "Career & business mentoring", short: "Mentoring", suggested: 25, blurb: "Forty years of work, one cup of coffee." },
  { id: "advice",   name: "Life advice",                short: "Life advice", suggested: 15, blurb: "Love, money, moving, raising kids. Honest answers." },
  { id: "company",  name: "Company & conversation",     short: "Company",   suggested: 15, blurb: "A friendly voice for your kid, your parent, or you." },
  { id: "penpal",   name: "Pen pal letters",            short: "Pen pals",  suggested: 0,  blurb: "Real letters, by post or email, for kids learning to write." },
  /* Handy help: TaskRabbit-style jobs, within the Grand-friendly limits below. Done at the family's home after a video hello. */
  { id: "handy",    name: "Small fixes & assembly",     short: "Small fixes", suggested: 25, handy: true, atHome: true, blurb: "A bookshelf from a box, a picture to hang, a cabinet door that sticks." },
  { id: "pets",     name: "Pet sitting & dog walks",    short: "Pets",      suggested: 18, handy: true, atHome: true, blurb: "Feeding, a gentle walk, company for a cat who misses you." },
  { id: "housesit", name: "House sitting & deliveries", short: "House sitting", suggested: 18, handy: true, atHome: true, blurb: "Wait in for the plumber or a delivery, water plants, bring in the mail." },
  { id: "organize", name: "Organizing & decluttering",  short: "Organizing", suggested: 22, handy: true, atHome: true, blurb: "A closet, a pantry, a box of old photos sorted and labeled." },
  { id: "errands",  name: "Errands nearby",             short: "Errands",   suggested: 18, handy: true, blurb: "Pick up a prescription, return a package, drop off the dry cleaning." },
  { id: "cards",    name: "Handwritten cards & gift wrapping", short: "Cards & wrapping", suggested: 18, handy: true, blurb: "Thank-you notes, invitations and presents wrapped properly." },
  /* Not listed: the free 15-minute video hello that comes before any home visit. */
  { id: "hello",    name: "Video hello (15 minutes, free)", short: "Hello", suggested: 0, hidden: true, blurb: "Meet on video before anyone visits a home." }
];

/* What Grands are never asked to do. Shown to families on every handy-help booking. */
window.HANDY_LIMITS = [
  "No ladders. A sturdy step stool is the limit.",
  "Nothing heavier than about 20 pounds.",
  "No electrical, gas, plumbing behind walls, or roof work.",
  "No driving anyone else's children, and no personal care like bathing or medication.",
  "You move anything heavy into place. The Grand assembles it.",
  "A Grand can stop or say no to any part of a job."
];

window.MODES = [
  { id: "video",  name: "Video call",              sub: "Inside Ask a Grand. No links or numbers to share (pilot)." },
  { id: "public", name: "In person, somewhere public", sub: "A library, cafe, park or community room." },
  { id: "familyHome", name: "At the family's home", sub: "Only after a first session on video or in public." },
  { id: "phone",  name: "Phone call",               sub: "Through Ask a Grand, so numbers stay private (pilot)." }
];

window.DURATIONS = [30, 60];


window.TIMES = [
  { id: "morning",   name: "Morning",   slots: ["9:00 am", "10:30 am"] },
  { id: "afternoon", name: "Afternoon", slots: ["1:00 pm", "3:00 pm", "4:30 pm"] },
  { id: "evening",   name: "Evening",   slots: ["6:00 pm", "7:00 pm", "7:45 pm"] }
];

/* photo: filled from research/photos.md (Unsplash, credited). null = monogram. */
window.SAMPLE_GRANDS = [
  {
    id: "rose", tz: "ET", name: "Rose", lastInitial: "M", age: 72, town: "Columbus, OH", photo: null, credit: null,
    tagline: "Retired second-grade teacher. I do all the voices.",
    about: "I taught second grade for 31 years at the same school, and I still keep a box of picture books by the door. These days my own grandkids live in Denver, so I read to them on video every Sunday. I'd love a few more listeners. I'm patient with wigglers and slow readers alike.",
    quote: "I still have the voice for the wolf. The kids think it's very scary. It isn't.",
    services: [{ id: "stories", rate: 20 }, { id: "homework", rate: 25 }, { id: "penpal", rate: 0 }],
    modes: ["video", "public"], days: [1, 2, 3, 4, 0], times: ["afternoon", "evening"],
    verified: true, joined: "Sample", sessions: 46,
    reply: "I'd be glad to read with your little one. Do they have a favorite book, or should I bring one of mine?",
    reviews: [
      { by: "Dana, parent", stars: 5, text: "My son asks for 'Miss Rose stories' every Tuesday now. She remembered his dog's name from the week before." },
      { by: "Kev, parent", stars: 4, text: "Lovely with my daughter. Video froze twice on our end, so we did 20 minutes instead of 30. She didn't mind." }
    ]
  },
  {
    id: "walter", tz: "ET", name: "Walter", lastInitial: "K", age: 78, town: "Pittsburgh, PA", photo: null, credit: null,
    tagline: "Forty years as a machinist. I can talk you through almost any fix.",
    about: "I worked the floor at a steel fabrication shop for four decades and built most of the furniture in my house. My wife says I fix things that aren't broken. If you've got a dripping faucet, a squeaky door or a kid who wants to learn to use a hand saw safely, I'll walk you through it.",
    quote: "Measure twice. Then call me before you cut.",
    services: [{ id: "fixit", rate: 20 }, { id: "handy", rate: 25 }, { id: "career", rate: 20 }, { id: "stories", rate: 15 }],
    modes: ["video", "phone", "public", "familyHome"], days: [1, 3, 5, 6], times: ["morning", "afternoon"],
    verified: true, joined: "Sample", sessions: 23,
    reply: "Happy to help. Send me a photo of the problem and tell me what tools you've got in the drawer.",
    reviews: [
      { by: "Priya, homeowner", stars: 5, text: "Talked me through replacing a toilet flapper over video in 15 minutes. Saved me a plumber visit." }
    ]
  },
  {
    id: "mae", tz: "ET", name: "Mae", lastInitial: "J", age: 81, town: "Atlanta, GA", photo: null, credit: null,
    tagline: "My peach cobbler has ended two family feuds.",
    about: "I raised five children and fed half the neighborhood. Nobody ever wrote my recipes down because I never measured anything, so now I'm teaching them out loud. Come cook with me on video, or bring your kids to the church kitchen on a Saturday.",
    quote: "I never measured a thing in my life, so you'll have to watch my hands.",
    services: [{ id: "recipes", rate: 15 }, { id: "company", rate: 15 }, { id: "advice", rate: 0 }],
    modes: ["video", "public", "phone"], days: [2, 4, 6], times: ["morning", "afternoon"],
    verified: true, joined: "Sample", sessions: 31,
    reply: "Well hello! Tell me what you want to cook and who's eating it, and I'll send you a list of what to buy.",
    reviews: [
      { by: "Jordan, college student", stars: 5, text: "Cooked her cornbread with her over video for my roommates. It tasted like my grandmother's kitchen." }
    ]
  },
  {
    id: "luis", tz: "CT", name: "Luis", lastInitial: "R", age: 69, town: "San Antonio, TX", photo: null, credit: null,
    tagline: "Spanish conversation and a very good tomato garden.",
    about: "I grew up in Monterrey and worked 35 years for the city water department. My grandkids answer me in English, so I know how easy it is to lose a language. I'll chat with your kids in Spanish about anything they like, slowly and with a lot of jokes. I also know far too much about tomatoes.",
    quote: "My grandkids answer me in English. I'd like somebody to answer me in Spanish.",
    services: [{ id: "language", rate: 20 }, { id: "garden", rate: 15 }, { id: "pets", rate: 15 }],
    modes: ["video", "public", "familyHome"], days: [1, 2, 3, 4, 5], times: ["afternoon", "evening"],
    verified: true, joined: "Sample", sessions: 58,
    reply: "¡Hola! Of course. How much Spanish does your child have already? Even zero is fine.",
    reviews: [
      { by: "Melissa, parent", stars: 5, text: "My kids were shy about speaking Spanish. Twenty minutes with Luis and they were arguing with him about soccer." }
    ]
  },
  {
    id: "harriet", tz: "ET", name: "Harriet", lastInitial: "B", age: 74, town: "Portland, ME", photo: null, credit: null,
    tagline: "Hems, patches and quilts. I'll teach you, or just do it.",
    about: "I sewed costumes for the community theater for 25 years. I can take up a hem by hand while holding a conversation, and I'll happily teach your teenager to sew on a button so they never have to call you about it again.",
    quote: "Bring me the jacket you can't throw away. I'll show you how to keep it.",
    services: [{ id: "mending", rate: 18 }, { id: "crafts", rate: 18 }, { id: "cards", rate: 18 }],
    modes: ["video", "public", "familyHome"], days: [2, 3, 4], times: ["morning", "afternoon"],
    verified: true, joined: "Sample", sessions: 19,
    reply: "Hello dear. What needs fixing? If you can, hold it up to the camera when we talk.",
    reviews: [
      { by: "Sam, student", stars: 5, text: "Fixed the jacket. Taught me the stitch. I've already used it twice." }
    ]
  },
  {
    id: "gene", tz: "CT", name: "Gene", lastInitial: "W", age: 70, town: "Chicago, IL", photo: null, credit: null,
    tagline: "Ran a print shop for 30 years. Ask me about starting something.",
    about: "I opened a print shop at 32 with a loan from my uncle and ran it until I was 64. I made most of the mistakes you can make with money, staff and landlords. I volunteer my time for young people starting a business or looking for their first real job. Bring your resume or your crazy idea. Fair warning: my granddaughter is usually on my lap.",
    quote: "I made every mistake you can make with a landlord. Ask me before you sign.",
    services: [{ id: "career", rate: 0 }, { id: "advice", rate: 0 }],
    modes: ["video", "public", "phone"], days: [1, 3, 5], times: ["morning", "evening"],
   volunteer: true, verified: true, joined: "Sample", sessions: 64,
    reply: "Glad you reached out. Tell me in a few sentences what you're working on, and what keeps you up at night about it.",
    reviews: [
      { by: "Aisha, first-time founder", stars: 5, text: "He read my business plan line by line and asked the questions my investors asked a month later." }
    ]
  },
  {
    id: "yoko", tz: "PT", name: "Yoko", lastInitial: "T", age: 76, town: "Seattle, WA", photo: null, credit: null,
    tagline: "Origami, Japanese, and stories from my mother's village.",
    about: "I came to Seattle in 1971 and taught Japanese at a community college for many years. My hands still remember every fold my mother taught me. Children love watching a crane appear from a square of paper. Grown-ups love it too, though they pretend not to.",
    quote: "The first crane is always crooked. Mine was too, in 1952.",
    services: [{ id: "crafts", rate: 22 }, { id: "language", rate: 22 }, { id: "stories", rate: 20 }],
    modes: ["video", "public"], days: [0, 2, 4, 6], times: ["morning", "afternoon"],
    verified: true, joined: "Sample", sessions: 27,
    reply: "Thank you for your message. Please have some square paper ready. Any paper is fine; we can cut it together.",
    reviews: [
      { by: "Ben, parent", stars: 5, text: "There are paper cranes all over our house now. Thanks, I guess." }
    ]
  },
  {
    id: "dolores", tz: "MT", name: "Dolores", lastInitial: "P", age: 67, town: "Phoenix, AZ", photo: null, credit: null,
    tagline: "Good company, good tamales, and I'm a great listener.",
    about: "I was a home health aide for 22 years, so I know how to sit with someone and make the afternoon go by. I still need a little income, and I'd rather earn it doing something I'm good at. I'm happy to visit your mom or dad for coffee and conversation, or teach a tamale day.",
    quote: "I'm good with quiet people. And with loud ones, honestly.",
    services: [{ id: "company", rate: 18 }, { id: "organize", rate: 20 }, { id: "errands", rate: 18 }, { id: "recipes", rate: 18 }],
    modes: ["public", "familyHome", "phone", "video"], days: [1, 2, 3, 4, 5, 6], times: ["morning", "afternoon"],
    verified: true, joined: "Sample", sessions: 40,
    reply: "Hi! I'd love to help. Tell me a little about who I'd be visiting and what they enjoy.",
    reviews: [
      { by: "Rachel, daughter", stars: 5, text: "My dad lights up on Dolores days. They do the crossword and argue about baseball." }
    ]
  },
  {
    id: "frank", tz: "ET", name: "Frank", lastInitial: "D", age: 83, town: "Boston, MA", photo: null, credit: null,
    tagline: "History teacher, 38 years. I remember 1969 in color.",
    about: "I taught American history at a public high school and never quite stopped. I'm the person to call for a school project about the moon landing, the 1960s, or what life was like before phones. I also write real letters, with a pen, to kids learning to write.",
    quote: "I watched the moon landing on a black-and-white set in my parents' living room. Ask me anything.",
    services: [{ id: "stories", rate: 0 }, { id: "homework", rate: 0 }, { id: "penpal", rate: 0 }],
    modes: ["video", "phone"], days: [1, 2, 3, 4, 5], times: ["morning", "afternoon"],
   volunteer: true, verified: true, joined: "Sample", sessions: 52,
    reply: "Delighted to hear from you. What's the assignment, and when is it due? Let's make your teacher jealous.",
    reviews: [
      { by: "Tessa, 7th grader's mom", stars: 5, text: "Frank's interview made my daughter's history project. She got an A and a new pen pal." }
    ]
  },
  {
    id: "grace", tz: "ET", name: "Grace", lastInitial: "O", age: 71, town: "Raleigh, NC", photo: null, credit: null,
    tagline: "Retired accountant. I make math make sense.",
    about: "I was a CPA for 36 years and tutored my grandchildren through algebra. I explain things three different ways until one sticks. I also help young adults with their first budget or their first tax return, with zero judgment.",
    quote: "If the first explanation doesn't work, I have two more.",
    services: [{ id: "homework", rate: 25 }, { id: "advice", rate: 20 }, { id: "career", rate: 25 }],
    modes: ["video", "public"], days: [1, 2, 3, 4], times: ["afternoon", "evening"],
    verified: true, joined: "Sample", sessions: 38,
    reply: "Hello! What grade, and what topic? Fractions, equations, or the dreaded word problems?",
    reviews: [
      { by: "Marcus, parent", stars: 5, text: "My son went from a D to a B in pre-algebra. Grace never once made him feel slow." }
    ]
  },
  {
    id: "samuel", tz: "ET", name: "Samuel", lastInitial: "A", age: 75, town: "Detroit, MI", photo: null, credit: null,
    tagline: "Community gardener. Your plants will thank me.",
    about: "After I retired from the auto plant I started a garden on an empty lot on my street. Twelve years later it feeds about thirty families. I'll walk your yard with you, look at your sad houseplants on video, or teach your kids to start seeds on the windowsill.",
    quote: "Point the camera at the plant. It'll tell me what's wrong.",
    services: [{ id: "garden", rate: 18 }, { id: "fixit", rate: 18 }, { id: "housesit", rate: 15 }, { id: "pets", rate: 15 }, { id: "stories", rate: 0 }],
    modes: ["video", "public", "familyHome"], days: [0, 1, 3, 5, 6], times: ["morning"],
    verified: true, joined: "Sample", sessions: 33,
    reply: "Good to hear from you. Point the camera at the plant and I'll tell you what it's trying to say.",
    reviews: [
      { by: "Lena, renter", stars: 4, text: "The fig made it. The beans are in a cup on the windowsill. He talks a lot about compost, which I was not ready for." }
    ]
  },
  {
    id: "ines", tz: "ET", name: "Inês", lastInitial: "C", age: 68, town: "Miami, FL", photo: null, credit: null,
    tagline: "Portuguese, Spanish, and the best feijoada in Florida.",
    about: "I was born in Lisbon, lived in São Paulo for 20 years and have been in Miami since 2004. I worked as a hotel concierge, so I can talk with anyone about anything. I'll practice Portuguese or Spanish with you, or cook a Sunday feijoada together.",
    quote: "We'll start with ordering coffee. Everything else follows from there.",
    services: [{ id: "language", rate: 20 }, { id: "recipes", rate: 20 }, { id: "company", rate: 15 }],
    modes: ["video", "public"], days: [2, 3, 5, 6, 0], times: ["afternoon", "evening"],
    verified: true, joined: "Sample", sessions: 21,
    reply: "Olá! Que bom. Tell me your level and what you want to be able to say. We start from there.",
    reviews: [
      { by: "Chris, traveler", stars: 5, text: "Prepped me for a trip to Portugal in four sessions. She drilled me on ordering coffee until I sounded local." }
    ]
  }
];

/* Sample families who send requests to a new Grand, so the Grand side can be tried. */
window.SAMPLE_FAMILIES = [
  { id: "okafor", name: "The Okafor family", note: "Our daughter Ada is 6 and loves animal stories. Her grandparents live overseas and she misses being read to. One of us will sit with her the whole time." },
  { id: "priya",  name: "Priya S.",          note: "I'm 29 and I never learned to cook anything my grandmother made. I'd love to learn one real dish from someone who actually knows." },
  { id: "marcus", name: "Marcus T.",         note: "My son is 11 and struggling with fractions. He needs someone patient who won't make him feel bad. I'll be in the room." }
];

window.SCAM_PATTERN = /(gift ?cards?|wire (me|the money|transfer)|western union|moneygram|bitcoin|crypto|verification code|the code (we|I) (sent|texted)|social security number|\bssn\b|bank (login|password|account|details)|routing number|pay (me )?(up ?front|in advance|before)|deposit first|send money|venmo|zelle|cash ?app|paypal|pay (you|me) directly|outside (the app|granted)|cash only|lend me|a loan|borrow (some )?money|power of attorney|sign (this|a|the) (paper|document|check|form))/i;

/* The Ask a Grand pledge. Both sides sign it before they can book or be booked. */
window.PLEDGE = {
  both: [
    "I'll be kind and patient with everyone I meet here.",
    "We'll say hello on video or somewhere public first.",
    "Payments stay in the Ask a Grand app. No cash, Venmo or gift cards.",
    "I'll never ask anyone for money, gifts, passwords or codes.",
    "Anyone can say no to anything, anytime, and if something feels off, I'll tell Ask a Grand."
  ],
  family: [],
  grand: []
};
