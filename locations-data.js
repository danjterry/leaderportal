// Citipointe Church locations. One record per location; the hub (/locations),
// every location page (/locations/<slug>) and the homepage location cards read from here.
//
// Rules:
// - Nashville and Franklin use only facts already published on citipointe.church.
// - Newport facts were verified 2 Dec 2026. Anything unconfirmed carries a `tbc` note,
//   which renders as a visible TBC tag. Never delete a tbc note without real info.
// - Every time carries its timezone (CT or PT).

const LEAD_PASTORS = { names: 'Joel & Savannah Ramsey', title: 'Lead Pastors, Citipointe Church', img: '/assets/pastors-ramsey.webp' };

const WEAR = { q: 'What should I wear?', a: 'Whatever you’re comfortable in. Most people are casual, and jeans are as normal as Sunday best. Come as you are.' };

const TN_FAQS = [
  WEAR,
  { q: 'How long is the service?', a: 'Service runs 2 hours. You can expect powerful worship, practical teaching, and an opportunity to receive prayer.' },
  { q: 'Where do my kids go?', a: 'A fun, safe kids program runs during service for ages 1 (and walking) to 11, led by trained and background-checked team members. A families and mother’s lounge is also available.' },
  { q: 'Where do I park?', a: 'There’s free parking on site. Our team will be outside to guide you in and walk you to the door.' },
];

const LOCATIONS = [
  {
    slug: 'nashville',
    name: 'Nashville',
    formal: 'Citipointe Church Nashville',
    region: 'Nashville, Tennessee',
    state: 'TN',
    tz: 'CT',
    tzName: 'Central Time',
    day: 'Sundays',
    time: '10am',
    venue: ['7533 Lords Chapel Drive', 'Nashville, TN'],
    mapQuery: '7533 Lords Chapel Drive Nashville TN',
    hero: '/assets/arrival-flags.webp',
    heroAlt: 'Families arriving at Citipointe Nashville, welcomed at the flags',
    lead: 'Come as you are. We’d love to save you a seat, meet you at the door, and help your kids get checked in.',
    faqs: TN_FAQS,
    leaders: [LEAD_PASTORS],
    ministries: [
      { kicker: 'Kids', name: 'Citipointe Kids', meets: 'Sundays during service, 10am CT.', detail: 'Ages 1 (and walking) to 11.' },
      { kicker: 'Youth', name: 'Youth Society', meets: 'Sundays, 6:00 to 8:30pm CT' },
      { kicker: 'Young adults', name: 'YA Society', meets: 'Gatherings throughout the month. Connect with us and we’ll personally invite you to the next one.' },
      { kicker: 'Preschool', name: 'Mothers Day Out', meets: 'Tuesdays & Thursdays, 9am to 3pm CT' },
      { kicker: 'Moms', name: 'Moms & Tots', meets: 'Biweekly Wednesdays, 9:30 to 11:30am CT' },
      { kicker: 'Men', name: 'Forged', meets: 'Third Monday of each month, 6:30pm CT' },
      { kicker: 'Seniors', name: 'Salt & Light', meets: 'Wednesdays at 12pm CT' },
    ],
    visitForm: true, // Jotform plan-a-visit form, campus pre-selected
    contact: { phone: '(615) 235-5675', email: 'nashville@citipointechurch.com', instagram: 'citipointenashville' },
  },
  {
    slug: 'franklin',
    name: 'Franklin',
    formal: 'Citipointe Church Franklin',
    region: 'Franklin, Tennessee',
    state: 'TN',
    tz: 'CT',
    tzName: 'Central Time',
    day: 'Sundays',
    time: '11am',
    venue: ['Expression City Theatre', '1724a General George Patton Dr', 'Brentwood, TN 37027'],
    mapQuery: '1724a General George Patton Dr Brentwood TN',
    hero: '',
    heroTbc: 'Franklin hero photo',
    lead: 'Come as you are. We’d love to save you a seat, meet you at the door, and help your kids get checked in.',
    faqs: TN_FAQS,
    leaders: [
      { names: 'Ethan & Emma-Grace Sherrer', title: 'Franklin Location Leaders', img: '/assets/pastors-sherrer.webp' },
      LEAD_PASTORS,
    ],
    ministries: [
      { kicker: 'Kids', name: 'Citipointe Kids', meets: 'Sundays during service, 11am CT.', detail: 'Ages 1 (and walking) to 11.' },
      { kicker: 'Youth, young adults & more', name: 'At our Nashville location', meets: 'Youth Society, YA Society, Forged and Salt & Light meet at Citipointe Church Nashville.', href: '/locations/nashville', hrefLabel: 'See Nashville' },
    ],
    visitForm: true,
    contact: { phone: '(615) 235-5675', email: 'nashville@citipointechurch.com', instagram: 'citipointefranklin' },
  },
  {
    slug: 'newport',
    name: 'Newport',
    formal: 'Citipointe Church Newport',
    region: 'Newport, Washington',
    state: 'WA',
    tz: 'PT',
    tzName: 'Pacific Time',
    day: 'Sundays',
    time: '10am',
    venue: ['430 W 3rd St', 'Newport, WA 99156'],
    mapQuery: '430 W 3rd St Newport WA 99156',
    hero: '',
    heroTbc: 'Newport building or Sunday gathering photo',
    lead: 'Come as you are. We’d love to save you a seat, meet you at the door, and help your family feel at home.',
    lengthTbc: 'Service length. Currently listed as 10:00 to 11:30am PT.',
    acknowledgement: 'We’re honoured to continue the story of Newport Community Church, which has loved and served this town for generations.',
    acknowledgementTbc: 'Wording to be approved',
    faqs: [
      WEAR,
      { q: 'How long is the service?', a: 'You can expect worship, teaching from the Word, and time with people afterwards.', tbc: 'Length to confirm. Currently listed as 10:00 to 11:30am PT.' },
      { q: 'Where do my kids go?', a: 'Childcare and children’s ministry are offered during the Sunday service. On your first visit, come a few minutes early and our team will help you get settled.', tbc: 'Ages and check-in.' },
      { q: 'Where do I park?', a: '', tbc: 'Parking, which entrance to use, and whether a team will meet people outside.' },
    ],
    leaders: [
      { names: '', title: 'Newport Location Leaders', img: '', tbc: 'Names and photo' },
      LEAD_PASTORS,
    ],
    ministries: [
      { kicker: 'Kids', name: 'Citipointe Kids', meets: 'Sundays during service, 10am PT', tbc: 'Ages and check-in.' },
      { kicker: 'Youth', name: 'Youth Society', meets: 'Current rhythm: Youth Night for middle and high school, every other Sunday, 5:30 to 7:30pm PT.', tbc: 'Night and time under Citipointe.' },
      { kicker: 'Young adults', name: 'YA Society', meets: 'Current rhythm: every other Thursday, 6:30 to 8:00pm PT.', tbc: 'Night and time under Citipointe.' },
    ],
    nextStepsTbc: 'Newport dates for Heartbeat, Lifegroups, teams and baptism.',
    visitForm: false,
    visitTbc: 'Plan-a-visit form for Newport, and who it notifies.',
    contact: { phone: '', phoneTbc: 'current number is (509) 447-4121', email: '', emailTbc: 'suggested newport@citipointechurch.com', hoursTbc: 'Office hours' },
  },
];

LOCATIONS.forEach(l => {
  l.when = `${l.day} at ${l.time}`;
  l.whenTz = `${l.day} at ${l.time} ${l.tz}`;
  l.href = `/locations/${l.slug}`;
  l.map = 'https://www.google.com/maps/search/?api=1&query=' + l.mapQuery.replace(/ /g, '+');
  l.mapEmbed = 'https://www.google.com/maps?q=' + encodeURIComponent(l.mapQuery) + '&output=embed';
});

if (typeof window !== 'undefined') window.CP_LOCATIONS = LOCATIONS;
export default LOCATIONS;
