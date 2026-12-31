/* Packet text for Elite Mindset: The Teen Guide and 14-Day Challenge.
 * Source: elite-mindset-teen-guide-14-day-challenge-v01.pdf. Do not invent book copy. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Elite14Content = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DAYS = [
    {
      day: 1,
      title: 'Name the Gap',
      checkpoint: 0,
      read: 'Introduction: The Gap (pp. 1-6)',
      action: "Write your one-sentence 'Who I Want to Be at 25' statement on a piece of paper and tape it to your bedroom wall where you see it every morning.",
      trade: '14 minutes of brisk walking outside with no phone or earbuds.',
      reflect: 'When no one is watching, what is one habit I want to represent who I really am?'
    },
    {
      day: 2,
      title: 'Know Your Brain',
      checkpoint: 0,
      read: 'Ch 6: The ELT Framework (pp. 51-58)',
      action: 'Set up a phone charging spot outside your bedroom (kitchen or hallway). Put your phone there at 10 PM tonight, and set a basic alarm if you need one.',
      trade: '14 minutes of pushups, bodyweight squats, and planks.',
      reflect: 'Which stage of ELT describes my last seven days honestly, and what is one proof my brain can change?'
    },
    {
      day: 3,
      title: 'Map Your Cycle & Triggers',
      checkpoint: 1,
      read: 'Ch 3: The Endless Cycle (pp. 23-29)',
      action: 'Fill in your Top 3 Triggers & Danger Hours box on Page 2. Then claim your Day 3 Checkpoint reward with your dad.',
      trade: '14 minutes shooting basketball, playing guitar, or doing a skill drill.',
      reflect: 'What did my brain try to tell me during the hardest moment of the last three days?'
    },
    {
      day: 4,
      title: 'Spot the Trigger Web',
      checkpoint: 0,
      read: 'Ch 7: When Everything Becomes a Trigger (pp. 59-69)',
      action: 'Unfollow, mute, or delete one app, account, or feed that quietly sets off your trigger web. Remove the frictionless trap.',
      trade: '14-minute run or fast walk around the neighborhood.',
      reflect: 'What sneaky trigger (boredom, scrolling, stress) usually starts the chain before I even notice?'
    },
    {
      day: 5,
      title: 'Make Your First Trade',
      checkpoint: 0,
      read: 'Ch 8: The 14-Minute Trade (pp. 70-76)',
      action: "Pick your go-to 14-Minute Trade for your toughest hour of the day. Practice the 3-step Gap Breaker once today: say 'Not right now,' stand up, change rooms.",
      trade: 'Your chosen go-to 14-Minute Trade at your highest-risk hour.',
      reflect: 'How did my urge change after I stood up and physically changed rooms?'
    },
    {
      day: 6,
      title: 'Lock In the Rules',
      checkpoint: 0,
      read: 'Ch 8: The 14-Minute Trade (pp. 77-83)',
      action: 'Review the rules of the trade: one trade at a time, non-negotiable, keep it simple, track it, and never miss twice.',
      trade: '14 minutes calling or hanging out in person with a real friend.',
      reflect: 'What makes a 14-minute trade feel doable even on a tired, stressful school day?'
    },
    {
      day: 7,
      title: 'Measure Becoming, Not Days',
      checkpoint: 2,
      read: 'Ch 9: Checkpoints, Not Finish Lines (pp. 84-94)',
      action: 'Do your first 5-minute Sunday Check-In with your dad or mentor (wins, hard moments, next checkpoint). Claim your Day 7 reward!',
      trade: '14 minutes of prayer, quiet reflection, or listening to a good audiobook.',
      reflect: 'What is one moment this week where I responded differently than I would have a month ago?'
    },
    {
      day: 8,
      title: 'Own Your Morning',
      checkpoint: 0,
      read: 'Ch 10: Wake Up on Purpose (pp. 97-106)',
      action: 'Win the evening first: phone out by 10 PM, lights out on time, and spend your first 14 minutes awake without touching a screen.',
      trade: '14-minute morning start: make your bed, drink water, stretch, and read.',
      reflect: 'How did starting the morning without my phone change my energy for the rest of the day?'
    },
    {
      day: 9,
      title: 'Train Your Body',
      checkpoint: 0,
      read: 'Ch 11: Your Body, Your Strength (pp. 107-115)',
      action: 'Run a HALT check (Hungry, Angry, Lonely, Tired) before dinner. Fix the one physical need your body has been shouting about.',
      trade: '14+ minutes of hard physical training (lift, run, sports, or pushup circuit).',
      reflect: 'Which HALT state (Hungry, Angry, Lonely, Tired) makes me most vulnerable right now?'
    },
    {
      day: 10,
      title: 'Break the Silence',
      checkpoint: 0,
      read: 'Ch 12: Find Your Mentors (pp. 116-123)',
      action: 'Text or talk to one mentor (your dad, a coach, a youth leader, or Troy) and share one real win from the challenge so far.',
      trade: '14 minutes reading a biography or growth book by a mentor at a distance.',
      reflect: 'Why does honesty with one trusted person take so much power away from a secret habit?'
    },
    {
      day: 11,
      title: 'Get It Out of Your Head',
      checkpoint: 0,
      read: 'Ch 13: Find Your Voice (pp. 124-132)',
      action: 'Write down the exact excuse your brain uses when you are stressed or bored. Read it on paper so you can see it is wiring, not truth.',
      trade: '14 minutes of journaling, sketching, or playing guitar to clear your head.',
      reflect: 'What thought loop loses its grip as soon as I put it on paper?'
    },
    {
      day: 12,
      title: 'Plan for the Fall',
      checkpoint: 0,
      read: 'Ch 14: When You Fall (pp. 135-143)',
      action: "Cut out the Wallet Urge Card on Page 11 and fill in your 'Why at 25' line. Put it in your wallet or phone case before you need it.",
      trade: '14 minutes walking outside or shooting hoops to reset after school.',
      reflect: 'Why is speed of return more important than perfection if I ever stumble?'
    },
    {
      day: 13,
      title: 'Cast Your Votes',
      checkpoint: 0,
      read: 'Ch 15: When Habits Reshape Identity (pp. 144-151)',
      action: 'List three daily votes you cast this week (mornings, phone habit, movement, reading). Notice the evidence you are building.',
      trade: '14 minutes of your favorite trade from the last two weeks.',
      reflect: 'Based on my actual actions this week, I am becoming someone who...'
    },
    {
      day: 14,
      title: 'Live Your Miracle',
      checkpoint: 3,
      read: 'Ch 19: You Are the Miracle (pp. 183-190) | Optional: Ch 18 & 20',
      action: 'Complete the Day 14 Reflection on Page 11, do your Sunday Check-In, claim your Day 14 reward with your dad, and set your next 14-day checkpoint.',
      trade: '14 minutes of gratitude, prayer, or a victory workout.',
      reflect: 'What surprised me most about what I am capable of over the last 14 days?'
    }
  ];

  const TRADES = [
    { id: 'pushups', name: 'Pushups / Circuit', detail: 'Sets of pushups, squats, or planks until your heart rate spikes.' },
    { id: 'run', name: 'Run Outside', detail: 'Lace up and run around the block. Cold air resets your brain fast.' },
    { id: 'basketball', name: 'Basketball / Sports', detail: 'Shoot free throws, work handles, or run a solo drill in the driveway.' },
    { id: 'guitar', name: 'Guitar / Music', detail: 'Pick up a guitar or instrument and lock into learning a riff or song.' },
    { id: 'walk', name: 'Brisk Walk', detail: 'Walk 7 minutes out and 7 minutes back. Leave your phone at home.' },
    { id: 'friend', name: 'Call a Friend', detail: 'Call or text a real friend to talk, shoot hoops, or hang out in person.' },
    { id: 'prayer', name: 'Prayer or Quiet Reflection', detail: 'Step away from screens, slow your breathing, pray honestly, or write two lines in a notebook about what is actually stressing you out.' },
    { id: 'own', name: 'Your Own Trade', detail: '' }
  ];

  const GAP_STEPS = [
    { n: 1, title: 'Say "Not right now."', detail: 'Say it out loud. You are not promising forever; you are just pausing the autopilot for five seconds.' },
    { n: 2, title: 'Stand up immediately.', detail: "Put both feet on the floor. A physical change in posture interrupts your brain's script faster than willpower." },
    { n: 3, title: 'Change rooms.', detail: 'Walk out of your bedroom into the kitchen, hallway, or outside. Leave the phone behind and start a 14-Minute Trade.' }
  ];

  const URGE_CARD = {
    title: 'WIDEN THE GAP',
    kicker: 'URGE CARD',
    steps: [
      'Say out loud: "Not right now."',
      'Stand up. Both feet on the floor.',
      'Change rooms. Leave the phone.',
      'Start a 14-Minute Trade right now:'
    ],
    tradesLine: 'Pushups • Run • Basketball • Guitar • Walk • Call a friend • Prayer',
    whyLabel: 'MY WHY AT 25',
    neverMiss: 'NEVER MISS TWICE',
    slipTitle: 'IF I SLIP (STUMBLE PROTOCOL):',
    slipSteps: [
      'Stop the binge in the first 5 min.',
      'Tell my dad or mentor within 24 hrs.',
      'Write the trigger. Make a trade today.'
    ],
    close: 'One slip is a stumble, not zero.',
    motto: 'Direction over distance.'
  };

  const CHECKPOINTS_COPY = {
    heading: 'Checkpoints, Not Finish Lines',
    cite: 'Ch 9, pp. 84-94',
    body: 'Stop obsessing over streak counters. Counting days makes every slip feel like your whole life exploded back to zero. As Troy writes in Chapter 9: "Days matter. But days alone do not tell you who you are becoming." Instead of white-knuckling a streak forever, aim for clear Checkpoints at Day 3, Day 7, and Day 14. At each checkpoint, pause, look at who you are becoming, and celebrate with a reward you pick with your dad.',
    rewardsLabel: 'MY CHECKPOINT REWARDS (PICK THESE WITH YOUR DAD)',
    items: [
      { day: 3, badge: 'CHECKPOINT 1', title: 'Map Your Cycle & Triggers', rewardLabel: 'Day 3 Reward' },
      { day: 7, badge: 'CHECKPOINT 2', title: 'Measure Becoming, Not Days', rewardLabel: 'Day 7 Reward' },
      { day: 14, badge: 'CHECKPOINT 3', title: 'Live Your Miracle', rewardLabel: 'Day 14 Reward' }
    ]
  };

  const STUMBLE = {
    heading: 'The Stumble Protocol: Never Miss Twice',
    intro: 'From Chapter 14 (When You Fall, pp. 135-143). A slip is a stumble, not zero. The real risk is shame turning one slip into a binge. When you slip, run this four-step reset immediately:',
    guideHeading: 'When You Fall: Never Miss Twice',
    guideCite: 'Ch 14, pp. 135-143',
    guideBody: 'One slip is a stumble, not back to zero. Your new brain wiring does not vanish because of one bad night. The real damage happens when shame convinces you to say, "I already blew it, so I might as well binge." That is the difference between stepping off the trail and bulldozing it. Your only metric after a slip is speed of return:',
    guideSteps: [
      'Tell someone within 24 hours. Text or talk to your dad or mentor. Light kills shame fast.',
      'Write down the trigger. What happened in the 30 minutes before? Learn from the data, not the guilt.',
      'Make a 14-Minute Trade that same day. Fire the new wiring immediately. Never miss twice.'
    ],
    steps: [
      {
        id: 'first5',
        title: 'First 5 Minutes',
        body: 'Close the screen, stand up, walk out of the room, and say out loud: "One stumble does not erase my work. I am stopping the binge right now."'
      },
      {
        id: 'tell',
        title: 'Tell Someone (24 Hrs)',
        body: 'Tell your dad or mentor within 24 hours. Keep it plain and honest: "I slipped last night. Here is what triggered it, and here is my reset."'
      },
      {
        id: 'trigger',
        title: 'Write the Trigger',
        body: 'Note the exact time, place, and feeling (HALT, phone in bed, stress, boredom) so you patch the gap instead of repeating it.'
      },
      {
        id: 'trade',
        title: 'Trade Same Day',
        body: 'Make a 14-Minute Trade that very same day. Firing the new pathway within 24 hours keeps the old road from taking back over.'
      }
    ],
    personLabel: 'My Go-To Person to Text Within 24 Hours:',
    moveLabel: 'My First 5 Minutes Move (Where I Will Walk & What I Will Do):'
  };

  const SUNDAY = {
    heading: 'One Mentor & Sunday Check-In',
    cite: 'Ch 12, pp. 116-123',
    body: 'Secrecy is the habit\'s best friend. You already have a huge advantage: a dad who is in your corner and wants you to win. Pair up with your dad or one trusted mentor for a quick 5-minute Sunday Check-In every week. Keep it simple and honest with three questions:',
    questions: [
      { id: 'wins', label: 'Wins', prompt: 'What went well this week?' },
      { id: 'hard', label: 'Hard Moments', prompt: 'Where did I feel the strongest pull?' },
      { id: 'next', label: 'Next Checkpoint', prompt: 'What am I aiming for this week?' }
    ],
    week1: 'WEEK 1 CHECK-IN (DAY 7)',
    week2: 'WEEK 2 CHECK-IN (DAY 14)',
    logTitle: 'WEEKLY SUNDAY CHECK-IN LOG (5 MINUTES WITH YOUR DAD OR MENTOR)'
  };

  const DAY14_REFLECTION = {
    heading: 'Day 14 Reflection: Who Am I Becoming?',
    questions: [
      'What is one real difference you notice in yourself today compared to Day 1?',
      'Which 14-Minute Trade worked best for you when stress, boredom, or urges hit?',
      'Look at the evidence from the last 14 days. Finish this sentence: "I am becoming a young man who..."',
      'What is your next checkpoint (Day 30) and one daily standard you are keeping locked in?'
    ]
  };

  const TROY_NOTE = {
    heading: 'A Note from Troy',
    paragraphs: [
      'Isaiah, I am proud of you for stepping into this at 17. Most guys hide this battle for decades because they think silence makes them look strong. It does the opposite. Facing it honestly right now gives you a twenty-year head start I would give almost anything to have had at your age.',
      'Do not chase perfection over the next two weeks. Chase direction. Keep your phone out of your room at 10 PM, win your first 14 minutes every morning, read a few pages every day, move your body, and talk to your dad or mentor when a day gets heavy. If you stumble, get right back up the same day and never miss twice.',
      'You are 1 in 400 trillion. You were not built to spend your life hiding in a loop. You were built to lead your own mind and live wide awake. I am in your corner, and your dad is too. Let\'s get to work.'
    ],
    signoff: 'Troy Dircks | eltmindset.com'
  };

  const TRACKER = {
    heading: '14-Day Progress Tracker',
    kicker: 'KEEP ON YOUR DESK OR WALL',
    intro: 'Check each box as you complete it. Remember: this is not a perfection test. It is evidence of direction and consistency. Highlighted rows mark your three Checkpoints (Days 3, 7, and 14).',
    columns: [
      'MORNING 14 (NO PHONE)',
      '14-MIN TRADE MADE',
      'READ OR LISTEN',
      'PHONE OUT BY 10 PM',
      'QUICK NOTE, TRADE USED, OR WIN'
    ]
  };

  const WHY = {
    heading: 'Name Your "Why" & Faith as Foundation',
    body: 'Saying "no" to a habit gets ten times easier when you have a bigger "yes" in front of you. Picture yourself at age 25: your character, your confidence, your future relationships, your discipline, the way you carry yourself. Write one clear sentence describing who you want to be at 25, and put it on your wall.',
    label: 'WHO I WANT TO BE AT 25 (ONE SENTENCE FOR YOUR WALL)'
  };

  const TRIGGERS = {
    heading: 'Map Your Cycle & The Trigger Web',
    body: 'Urges rarely come out of nowhere. They follow a pattern called the Trigger Web. For most guys your age, the web is made of ordinary moments: late nights alone in your bedroom, scrolling your phone in bed, stress over a test or a bad game, boredom after homework or gaming, or being HALT (Hungry, Angry, Lonely, or Tired). When you map your triggers on paper, they stop ambushing you.',
    columns: ['MY TOP 3 TRIGGERS', 'TIME OF DAY', 'WHAT I USUALLY FEEL RIGHT BEFORE (STRESS, BORED, TIRED...)']
  };

  const GAP_QUOTE = {
    text: '"There is a space between the trigger and the act. It might only last a few seconds. But it is real. And it can be expanded."',
    cite: 'Elite Mindset, Chapter 3: The Endless Cycle (p. 26)',
    lead: 'You cannot out-argue a craving while lying in bed staring at a screen. Break the loop physically the second you feel the pull. Use these three moves in order:'
  };

  const COVER = {
    eyebrow: 'ELITE MINDSET | TEEN EDITION',
    title: 'Elite Mindset:',
    subtitle: 'The Teen Guide and 14-Day Challenge',
    tagline: 'Rewire your brain. Reclaim your life.',
    prepared: 'PREPARED SPECIFICALLY FOR',
    intro: 'You are 17, and you are not broken. A habit hijacked your brain\'s reward system, and the same brain that learned that loop can learn a stronger one. This packet adapts the core tools from Elite Mindset for your actual life: your phone, your bedroom, late nights, school stress, sports, and building the man you want to be at 25.',
    author: 'By Troy Dircks',
    book: 'Author of Elite Mindset: Breaking Free from Pornography Addiction',
    site: 'eltmindset.com',
    siteUrl: 'https://eltmindset.com'
  };

  const TRADE_MENU_LABEL = 'YOUR TEEN 14-MINUTE TRADE MENU (PICK ONE BEFORE AN URGE HITS)';

  const CHECKBOXES = [
    { id: 'morning14', today: 'Morning 14', tracker: 'MORNING 14 (NO PHONE)' },
    { id: 'tradeMade', today: 'Trade made', tracker: '14-MIN TRADE MADE' },
    { id: 'read', today: 'Read', tracker: 'READ OR LISTEN' },
    { id: 'phoneOut', today: 'Phone out of room', tracker: 'PHONE OUT BY 10 PM' }
  ];

  function dayByNumber(n) {
    return DAYS.find((row) => row.day === Number(n)) || null;
  }

  function tradeById(id) {
    return TRADES.find((row) => row.id === id) || null;
  }

  return {
    DAYS,
    TRADES,
    GAP_STEPS,
    URGE_CARD,
    CHECKPOINTS_COPY,
    STUMBLE,
    SUNDAY,
    DAY14_REFLECTION,
    TROY_NOTE,
    TRACKER,
    WHY,
    TRIGGERS,
    GAP_QUOTE,
    COVER,
    TRADE_MENU_LABEL,
    CHECKBOXES,
    dayByNumber,
    tradeById
  };
});
