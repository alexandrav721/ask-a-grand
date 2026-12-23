/* Ask a Grand for business (17 Dec 2026).
   The expert side: Grands with real careers, hired by small businesses by the hour
   or for a fixed-price project. Sample Grands stay FICTIONAL; firms named here are made up. */

(function () {
  /* range = what most freelancers in that field charge per hour (research/experts.md: Upwork, Thumbtack, NATP 2025 fee study; our estimates). suggested = the starting price we show. */
  const EXPERT_SERVICES = [
    { id: "books",     name: "Bookkeeping & catch-up",      short: "Bookkeeping",  suggested: 45,  range: [30, 65],  expert: true, blurb: "Months of receipts turned into clean books you can trust." },
    { id: "tax",       name: "Tax prep & planning",         short: "Taxes",        suggested: 100, range: [75, 150], expert: true, licensed: true, blurb: "Quarterly estimates, deductions, a return prepared and signed. Licensed Grands only." },
    { id: "cashflow",  name: "Cash flow & pricing",         short: "Cash flow",    suggested: 85,  range: [50, 150], expert: true, blurb: "Know when the money runs short, and whether you're charging enough." },
    { id: "bizplan",   name: "Business plans & loans",      short: "Business plans", suggested: 85, range: [50, 150], expert: true, blurb: "A plan a banker will read, and the questions they'll ask." },
    { id: "hiring",    name: "Hiring & managing people",    short: "Hiring",       suggested: 75,  range: [45, 125], expert: true, blurb: "Your first hire, a fair wage, an interview that tells you something." },
    { id: "marketing", name: "Local marketing",             short: "Marketing",    suggested: 65,  range: [45, 100], expert: true, blurb: "Flyers, signs, word of mouth and what actually brings people in." },
    { id: "service",   name: "Customer service & reviews",  short: "Customer service", suggested: 60, range: [40, 90], expert: true, blurb: "How guests are greeted, how complaints are handled, how reviews get better." },
    { id: "ops",       name: "Operations & shop setup",     short: "Operations",   suggested: 75,  range: [50, 125], expert: true, blurb: "Layout, workflow, suppliers, equipment and the bottleneck nobody sees." }
  ];
  window.SERVICES.push(...EXPERT_SERVICES);

  /* What every expert booking stays within. Shown on expert profiles and orders. */
  window.EXPERT_RULES = [
    "Tax returns are prepared and signed only by Grands with an active IRS preparer number (PTIN), and \"CPA\" shows only after we check an active license. Audits and reviewed statements aren't offered here.",
    "Leases, contracts and HR: Grands share what they've learned running a business. It isn't legal advice, so have a lawyer read anything you sign.",
    "Licensed trade work (electrical, plumbing, gas) isn't booked here. Grands advise and plan; licensed pros do the work.",
    "What you share about your business stays between you and your Grand."
  ];

  const EXTRA = {
    grace: {
      bizTagline: "CPA for 36 years. I'll get your books clean and keep them that way.",
      services: [{ id: "books", rate: 60 }, { id: "tax", rate: 110 }, { id: "cashflow", rate: 90 }],
      work: [
        { role: "CPA and partner, small-business practice", where: "Raleigh, NC (a four-person firm)", years: "1987 to 2021" },
        { role: "Staff accountant", where: "A regional bank", years: "1979 to 1987" }
      ],
      licenses: [
        { name: "CPA license, North Carolina", status: "Active" },
        { name: "IRS preparer number (PTIN)", status: "Active for 2027" }
      ],
      packages: [
        { id: "catchup", svc: "books", title: "Catch up one quarter of books", price: 450, days: 7, includes: ["Bank and card statements matched to your books", "Every transaction sorted into the right category", "A one-page summary: what came in, what went out, what's off", "A 30-minute video call to walk you through it"] },
        { id: "cashcheck", svc: "cashflow", title: "Cash-flow check-up", price: 250, days: 7, includes: ["The next 13 weeks of money in and out, week by week", "The weeks you're likely to run short, and why", "What you make on each product or service after costs", "Three changes to consider, in plain words"] },
        { id: "taxreturn", svc: "tax", title: "Business tax return, prepared and signed", price: 400, days: 14, includes: ["Grace prepares and signs your return as your CPA", "Your books checked against it first", "A 30-minute call on what to change for next year"] },
        { id: "quarterly", svc: "tax", title: "Quarterly tax estimate, set up", price: 220, days: 5, includes: ["Your estimated federal and state payments for the year", "Due dates on one page", "What to set aside from each sale"] }
      ],
      bizReviews: [
        { by: "Tasha, owns a bakery", stars: 5, skill: "books", text: "Eight months of shoebox receipts. Grace had it sorted in a week and showed me the two subscriptions I'd forgotten about." },
        { by: "Omar, runs a cleaning company", stars: 5, skill: "cashflow", text: "I was charging the same as in 2019. She showed me I was losing money on deep cleans. Raised prices, kept every client." }
      ]
    },
    gene: {
      bizTagline: "Ran a print shop for 32 years, with six people on payroll. I've made the mistakes already.",
      services: [{ id: "bizplan", rate: 75 }, { id: "hiring", rate: 65 }, { id: "marketing", rate: 65 }],
      work: [
        { role: "Owner, print and copy shop", where: "Chicago, IL (six employees at its busiest)", years: "1987 to 2019" },
        { role: "Press operator", where: "A commercial printer", years: "1976 to 1987" }
      ],
      licenses: [],
      packages: [
        { id: "planreview", svc: "bizplan", title: "Business plan read-through, with written notes", price: 150, days: 5, includes: ["Gene reads your plan or loan application", "Written notes on what a banker will question", "A one-hour video call to go through it"] },
        { id: "firsthire", svc: "hiring", title: "Your first hire", price: 175, days: 5, includes: ["A job post that says what the work really is", "Eight interview questions that tell you something", "What to pay, checked against local wages"] }
      ],
      bizReviews: [
        { by: "Priya, opening a tea shop", stars: 5, skill: "bizplan", text: "Gene asked the questions my bank asked a month later. I had the answers ready because of him." }
      ]
    },
    walter: {
      bizTagline: "Forty years on a fabrication shop floor. I'll walk your shop with you on video.",
      services: [{ id: "ops", rate: 75 }],
      work: [
        { role: "Machinist, then shop floor lead", where: "Steel fabrication shop, Pittsburgh, PA", years: "1968 to 2010" }
      ],
      licenses: [],
      packages: [
        { id: "shopwalk", svc: "ops", title: "Shop layout walk-through", price: 220, days: 5, includes: ["A one-hour video walk through your shop", "A sketch of a better layout", "A written list of safety fixes, most urgent first"] },
        { id: "usedmachine", svc: "ops", title: "Buying a used machine", price: 150, days: 3, includes: ["What to check before you buy, for your machine", "A fair price range", "A video call while you look at it, if you like"] }
      ],
      bizReviews: [
        { by: "Dev, runs a two-person welding shop", stars: 5, skill: "ops", text: "Walter spotted that we were walking across the shop forty times a day for the same clamp. Small change, saved us an hour a day." }
      ]
    },
    samuel: {
      bizTagline: "31 years supervising an auto assembly line. I find the bottleneck.",
      services: [{ id: "ops", rate: 70 }],
      work: [
        { role: "Line supervisor, auto assembly plant", where: "Detroit, MI (crews of 25 to 40)", years: "1978 to 2009" }
      ],
      licenses: [],
      packages: [
        { id: "bottleneck", svc: "ops", title: "Find the bottleneck", price: 250, days: 7, includes: ["Two video calls watching your process run", "Where the work piles up, and why", "Three fixes in writing, cheapest first"] }
      ],
      bizReviews: [
        { by: "Lena, owns a meal-prep kitchen", stars: 5, skill: "ops", text: "We thought we needed another cook. Samuel showed us we needed a second packing table." }
      ]
    },
    ines: {
      bizTagline: "Head concierge for 18 years. I'll make your front counter feel like a good hotel.",
      services: [{ id: "service", rate: 60 }, { id: "marketing", rate: 55 }],
      work: [
        { role: "Head concierge", where: "A Miami Beach hotel", years: "2004 to 2022" },
        { role: "Front desk and guest relations", where: "Hotels in São Paulo", years: "1984 to 2004" }
      ],
      licenses: [],
      packages: [
        { id: "mystery", svc: "service", title: "Mystery visit and written report", price: 160, days: 7, includes: ["Inês visits or calls as a customer", "What went well and what didn't, in writing", "Five changes your team can make this week"] },
        { id: "reviewfix", svc: "service", title: "Answer your bad reviews", price: 120, days: 3, includes: ["Kind, short replies written for your ten worst reviews", "What the reviews have in common", "A one-line rule your team can follow"] }
      ],
      bizReviews: [
        { by: "Marco, owns a café", stars: 5, skill: "service", text: "Inês came in twice as a customer. Her report was kind and exactly right. Our reviews went from 3.9 to 4.5 in two months." }
      ]
    },
    /* Added 18 Dec 2026: five more sample experts, all fictional. */
    harriet: {
      bizTagline: "Ran an alterations shop for 33 years. I'll help you price your handmade work so it pays.",
      services: [{ id: "cashflow", rate: 55 }, { id: "ops", rate: 50 }],
      work: [
        { role: "Owner, alterations and tailoring shop", where: "Portland, ME (two seamstresses)", years: "1982 to 2015" },
        { role: "Costume lead, community theater (volunteer)", where: "Portland, ME", years: "1990 to 2015" }
      ],
      licenses: [],
      packages: [
        { id: "pricehandmade", svc: "cashflow", title: "Price your handmade work", price: 140, days: 5, includes: ["What each piece really costs you: materials, hours and the fees", "A price for each piece that pays you a fair hourly wage", "How to raise prices without losing your regulars", "A 30-minute video call"] },
        { id: "workroom", svc: "ops", title: "Set up your workroom", price: 120, days: 5, includes: ["A video look at your table, tools and storage", "A layout that cuts the walking and searching", "A list of what to buy secondhand, and what to skip"] }
      ],
      bizReviews: [
        { by: "Jen, sells quilts online", stars: 5, skill: "cashflow", text: "I was earning about four dollars an hour and didn't know it. Harriet's price sheet fixed that, and my best customers didn't blink." }
      ]
    },
    dolores: {
      bizTagline: "22 years as a home health aide. I'll help you train caregivers that families trust.",
      services: [{ id: "hiring", rate: 50 }, { id: "service", rate: 45 }],
      work: [
        { role: "Home health aide, then team trainer", where: "A home care agency, Phoenix, AZ", years: "1998 to 2020" }
      ],
      licenses: [],
      packages: [
        { id: "caretrain", svc: "hiring", title: "First-week training for new caregivers", price: 180, days: 7, includes: ["A first-week plan, day by day", "How to meet a new client and their family", "Ten hard moments and what to say in each", "A one-hour video session with your new hires"] },
        { id: "familycalls", svc: "service", title: "Handle family complaints well", price: 110, days: 3, includes: ["Your last five complaints read and answered", "A simple way to take the call and follow up", "A one-page guide for your team"] }
      ],
      bizReviews: [
        { by: "Andre, runs a small home care agency", stars: 5, skill: "hiring", text: "Our new aides used to quit in the first month. Dolores's first-week plan changed that. Three of four hires are still with us." }
      ]
    },
    rose: {
      bizTagline: "Taught for 31 years. I'll turn what's in your head into training your staff can follow.",
      services: [{ id: "hiring", rate: 50 }],
      work: [
        { role: "Second-grade teacher and new-teacher mentor", where: "A public elementary school, Columbus, OH", years: "1977 to 2008" }
      ],
      licenses: [],
      packages: [
        { id: "trainingguide", svc: "hiring", title: "A training guide for new staff", price: 160, days: 7, includes: ["Two video calls where you show Rose how you do the job", "A step-by-step guide with photos you take", "A short check a new hire can do at the end of each day"] }
      ],
      bizReviews: [
        { by: "Hector, owns a car wash", stars: 5, skill: "hiring", text: "Everything lived in my head. Rose got it out and onto six pages. My weekend crew finally does it the same way every time." }
      ]
    },
    frank: {
      bizTagline: "38 years teaching history. I'll find the story of your business and write it down.",
      services: [{ id: "marketing", rate: 50 }],
      work: [
        { role: "American history teacher", where: "A public high school, Boston, MA", years: "1965 to 2003" },
        { role: "Volunteer, town historical society newsletter", where: "Boston, MA", years: "2004 to now" }
      ],
      licenses: [],
      packages: [
        { id: "yourstory", svc: "marketing", title: "Your story, written", price: 150, days: 7, includes: ["A one-hour interview on video about how you started", "An About page for your website, about 300 words", "A short version for a menu, sign or social post"] }
      ],
      bizReviews: [
        { by: "Nadia, owns a family bakery", stars: 5, skill: "marketing", text: "Frank asked about my grandmother's oven and wrote it up so well that customers bring it up at the counter." }
      ]
    },
    luis: {
      bizTagline: "35 years running crews for a city water department. I'll help you schedule yours.",
      services: [{ id: "ops", rate: 60 }, { id: "hiring", rate: 55 }],
      work: [
        { role: "Field crew supervisor", where: "City water department, San Antonio, TX", years: "1986 to 2021" }
      ],
      licenses: [],
      packages: [
        { id: "crewschedule", svc: "ops", title: "A weekly schedule for your crews", price: 175, days: 5, includes: ["Your jobs, people and trucks laid out for a normal week", "Routes that cut the driving between jobs", "What to do when someone calls in sick", "A 45-minute video call"] }
      ],
      bizReviews: [
        { by: "Carla, runs a landscaping company", stars: 5, skill: "ops", text: "Luis redrew our routes on a Tuesday. By Friday we had fit in two more yards a day." }
      ]
    }
  };

  window.SAMPLE_GRANDS.forEach((g) => {
    const x = EXTRA[g.id];
    if (!x) return;
    g.services = [...x.services, ...g.services];
    g.bizTagline = x.bizTagline; g.work = x.work; g.licenses = x.licenses; g.packages = x.packages;
    g.reviews = [...(g.reviews || []), ...x.bizReviews];
    if (!g.days.includes(2)) g.days = [...g.days, 2].sort();
  });
})();
