import pool from './db.js';

// ------------------------------------------------------------
// Seed content
// ------------------------------------------------------------
// Each career holds an ordered ladder of ROLES (Intern -> Junior
// -> Senior). Each role is a multi-question scenario: an ordered
// list of questions, each with a strong, a passable, and a poor
// option — XP and feedback teach the trade-off. A role's score is
// the % of XP earned across its questions; clearing a role with
// >= pass_score unlocks the next one.
// ------------------------------------------------------------

const demoUser = { name: 'Demo Explorer', email: 'demo@careersim.app' };

const careers = [
  {
    title: 'Software Engineer',
    difficulty: 'Beginner',
    description:
      'Build, ship, and maintain software. Balance speed against quality while keeping systems reliable for real users.',
    roles: [
      {
        title: 'Intern',
        blurb: 'Your first months on the team. Learn the ropes, ask good questions, and build trust.',
        questions: [
          {
            title: 'Stuck for hours',
            description:
              'You have been stuck on a local setup issue for three hours and made no progress. The team is busy shipping. What do you do?',
            options: [
              { text: 'Timebox one more focused attempt, then ask a teammate a specific question', xp: 20, feedback: 'Right instinct — a short, well-researched question respects everyone’s time and unblocks you.' },
              { text: 'Keep struggling alone all day to prove yourself', xp: 7, feedback: 'Persistence is good, but burning a day in silence costs the team more than a question would.' },
              { text: 'Paste in a fix from the internet without understanding it', xp: 2, feedback: 'It might run, but code you don’t understand becomes tomorrow’s bug.' },
            ],
          },
          {
            title: 'Your first code review',
            description:
              'A senior engineer leaves twelve comments on your first pull request. Some sting a little. How do you respond?',
            options: [
              { text: 'Ask questions, learn the reasoning, and apply the feedback', xp: 20, feedback: 'Exactly how juniors grow fastest — reviews are mentorship, not criticism.' },
              { text: 'Accept every change without understanding why', xp: 6, feedback: 'You’ll unblock the PR but miss the lesson, and repeat the mistake.' },
              { text: 'Push back defensively on each comment', xp: 2, feedback: 'Defensiveness shuts down the people most willing to teach you.' },
            ],
          },
          {
            title: 'You broke the build',
            description:
              'Your latest commit turned CI red and the whole team is now blocked from merging. What is your move?',
            options: [
              { text: 'Own it, revert or fix immediately, and tell the team', xp: 20, feedback: 'Owning a mistake quickly builds more trust than never breaking anything.' },
              { text: 'Quietly hope a teammate notices and fixes it', xp: 3, feedback: 'Silence wastes the team’s time and erodes trust when discovered.' },
              { text: 'Blame the flaky pipeline', xp: 0, feedback: 'Deflecting blame costs credibility far more than the broken build.' },
            ],
          },
        ],
      },
      {
        title: 'Junior',
        blurb: 'You own real features now. Ship safely, keep the codebase healthy, and handle incidents.',
        questions: [
          {
            title: 'Checkout is down',
            description:
              'A production bug is affecting customers during checkout. Revenue is dropping by the minute and support tickets are piling up. What do you do first?',
            options: [
              { text: 'Investigate the logs to find the root cause', xp: 20, feedback: 'Strong move. Understanding the root cause prevents the bug from returning and guides a real fix.' },
              { text: 'Roll back the most recent deployment', xp: 15, feedback: 'Reasonable. A rollback restores service fast, but you still owe a root-cause investigation afterward.' },
              { text: 'Ignore it and hope it resolves itself', xp: 0, feedback: 'Customers keep failing checkout and trust erodes. Inaction is rarely a fix.' },
            ],
          },
          {
            title: 'The 2,000-line pull request',
            description:
              'A teammate opens a pull request touching 2,000 lines across the codebase with no description. They need it merged today. How do you respond?',
            options: [
              { text: 'Ask them to split it into smaller, reviewable PRs', xp: 20, feedback: 'Excellent. Small PRs are easier to review, safer to revert, and catch more bugs.' },
              { text: 'Skim it and approve to unblock them', xp: 5, feedback: 'Risky. Rubber-stamping large changes is how subtle bugs reach production.' },
              { text: 'Review it line by line over the next three days', xp: 10, feedback: 'Thorough, but it blocks the team. A smaller PR would have served everyone better.' },
            ],
          },
          {
            title: 'Flaky test in CI',
            description:
              'A test fails about one run in five for no obvious reason, and people have started re-running the pipeline until it passes. How do you handle it?',
            options: [
              { text: 'Reproduce and fix the underlying race condition', xp: 20, feedback: 'Right call. Flaky tests destroy trust in CI; fixing the cause keeps the suite meaningful.' },
              { text: 'Delete the test so the pipeline goes green', xp: 0, feedback: 'You lost coverage and hid a real defect. Green for the wrong reason is worse than red.' },
              { text: 'Add an automatic retry on that test', xp: 8, feedback: 'A pragmatic stopgap, but retries can mask genuine intermittent bugs in production.' },
            ],
          },
        ],
      },
      {
        title: 'Senior',
        blurb: 'You shape systems and grow people. Optimize for the long game, not just the next ship.',
        questions: [
          {
            title: 'Tech debt vs. the deadline',
            description:
              'You can hit the launch date by copy-pasting logic into three services, or slip two days to extract a shared module. The PM is watching. What do you choose?',
            options: [
              { text: 'Extract the shared module and document the slip', xp: 18, feedback: 'Sustainable. A short, well-communicated slip beats months of triplicated maintenance.' },
              { text: 'Copy-paste now and file a cleanup ticket', xp: 10, feedback: 'Acceptable if the ticket is real and prioritized — but cleanup tickets often rot.' },
              { text: 'Copy-paste and move on quietly', xp: 3, feedback: 'Invisible debt compounds. The next engineer pays the interest.' },
            ],
          },
          {
            title: 'A struggling teammate',
            description:
              'A junior on your team keeps missing the mark and the deadline is close. How do you handle it?',
            options: [
              { text: 'Pair with them and set up regular, specific feedback', xp: 20, feedback: 'Multiplying others is the core of senior work.' },
              { text: 'Quietly do their tasks yourself to hit the deadline', xp: 5, feedback: 'You ship now, but they never grow and you become the bottleneck.' },
              { text: 'Report them to the manager as underperforming', xp: 2, feedback: 'Escalating before coaching abandons your mentoring responsibility.' },
            ],
          },
          {
            title: 'The architecture decision',
            description:
              'You are choosing the design for a new service. The requirements today are modest but could grow. What guides your call?',
            options: [
              { text: 'Choose the simplest design that meets the real requirements', xp: 20, feedback: 'Senior engineers optimize for clarity and change, not cleverness.' },
              { text: 'Build a flexible system for every future case you can imagine', xp: 7, feedback: 'Speculative generality is debt you pay for long before you ever need it.' },
              { text: 'Adopt the trendy framework everyone is blogging about', xp: 4, feedback: 'Resume-driven design saddles the team with complexity it didn’t need.' },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Product Manager',
    difficulty: 'Intermediate',
    description:
      'Decide what to build and why. Align engineering, design, and the business around outcomes that matter to users.',
    roles: [
      {
        title: 'Intern',
        blurb: 'Learning the craft. Build context, ask sharp questions, and write your first specs.',
        questions: [
          {
            title: 'Drowning in requests',
            description:
              'Your inbox is full of feature requests from every direction on your first week. Where do you start?',
            options: [
              { text: 'Cluster the requests by user impact before reacting', xp: 20, feedback: 'Prioritization starts with understanding, not reacting to volume.' },
              { text: 'Handle them first-come, first-served', xp: 7, feedback: 'Fair-seeming, but it lets noise outrank impact.' },
              { text: 'Forward them all to engineering to scope', xp: 2, feedback: 'Dumping unfiltered asks on engineering is the opposite of your job.' },
            ],
          },
          {
            title: 'A meeting you don’t follow',
            description:
              'You are in a stakeholder meeting and half the acronyms and context are new to you. What do you do?',
            options: [
              { text: 'Ask clarifying questions and take notes', xp: 20, feedback: 'Curiosity early builds the context you’ll need to lead later.' },
              { text: 'Stay quiet and nod along', xp: 5, feedback: 'You miss the chance to learn and to surface a misunderstanding.' },
              { text: 'Pretend you understood and guess the details later', xp: 2, feedback: 'Guessing at requirements is how the wrong thing gets built.' },
            ],
          },
          {
            title: 'Writing your first spec',
            description:
              'You have been asked to write the spec for a small feature. How do you begin?',
            options: [
              { text: 'Define the problem and success metric before solutions', xp: 20, feedback: 'Great specs start with why and how you’ll know it worked.' },
              { text: 'Jump straight to listing the features and screens', xp: 7, feedback: 'Feature lists without a problem statement drift off target.' },
              { text: 'Copy a competitor’s feature set', xp: 4, feedback: 'Their context isn’t yours; copying skips the thinking.' },
            ],
          },
        ],
      },
      {
        title: 'Junior',
        blurb: 'You own a slice of the roadmap. Make trade-offs with data and protect the team’s focus.',
        questions: [
          {
            title: 'Two features, one sprint',
            description:
              'Sales wants a flashy dashboard to close a big deal; support wants a small fix that affects thousands of users daily. You can fund only one this sprint.',
            options: [
              { text: 'Quantify the impact of each, then decide with data', xp: 20, feedback: 'Exactly how a PM earns trust — decisions grounded in reach and impact, not the loudest voice.' },
              { text: 'Build the dashboard to land the big deal', xp: 10, feedback: 'Revenue matters, but one deal may not outweigh daily pain for thousands. Validate the trade-off.' },
              { text: 'Promise both and figure it out later', xp: 0, feedback: 'Over-committing burns credibility with engineering and stakeholders alike.' },
            ],
          },
          {
            title: 'The feature nobody uses',
            description:
              'A feature you championed launched a month ago. Usage is near zero. Leadership asks for an update at tomorrow’s review.',
            options: [
              { text: 'Present the data honestly with a learning and a next step', xp: 20, feedback: 'Mature leadership. Owning a miss and showing what you learned builds long-term trust.' },
              { text: 'Spin the metrics to look better than they are', xp: 0, feedback: 'Short-term cover, long-term damage. Manipulated metrics eventually surface.' },
              { text: 'Quietly request more time before reporting', xp: 6, feedback: 'Delay without a plan just postpones the conversation and looks evasive.' },
            ],
          },
          {
            title: 'Scope creep',
            description:
              'Mid-build, three stakeholders each add "just one more thing." The engineering lead warns the timeline is slipping. How do you respond?',
            options: [
              { text: 'Hold the scope and park new asks for the next cycle', xp: 18, feedback: 'Protecting scope protects the launch. A clear backlog reassures stakeholders their asks are not lost.' },
              { text: 'Let engineering decide what fits', xp: 9, feedback: 'Delegating the trade-off avoids your core job: prioritization is the PM’s call.' },
              { text: 'Accept the changes to keep everyone happy', xp: 5, feedback: 'Pleasing everyone now risks shipping late and disappointing all of them later.' },
            ],
          },
        ],
      },
      {
        title: 'Senior',
        blurb: 'You set product strategy. Navigate ambiguity, influence without authority, and guard the mission.',
        questions: [
          {
            title: 'Conflicting user research',
            description:
              'Interviews say users want simplicity; analytics show power users rely on advanced settings. Both groups are vocal. Which way do you steer the roadmap?',
            options: [
              { text: 'Design progressive disclosure so both are served', xp: 20, feedback: 'Great synthesis — hide complexity by default, reveal depth on demand.' },
              { text: 'Side entirely with the larger user segment', xp: 11, feedback: 'Defensible, but abandoning power users can cost your most engaged advocates.' },
              { text: 'Ship both as separate modes and move on', xp: 7, feedback: 'Two parallel experiences double the maintenance and can fracture the product.' },
            ],
          },
          {
            title: 'The CEO’s pet idea',
            description:
              'The CEO is convinced a flashy new feature will be a hit. Your data suggests otherwise. How do you handle it?',
            options: [
              { text: 'Show the data and propose a small experiment to test it', xp: 20, feedback: 'You respect the idea and the evidence at once — that’s real influence.' },
              { text: 'Build it immediately because they’re the CEO', xp: 5, feedback: 'Authority isn’t evidence; you may burn a quarter on a hunch.' },
              { text: 'Refuse the idea outright in the meeting', xp: 4, feedback: 'Being right rudely still loses you the room.' },
            ],
          },
          {
            title: 'A metric is being gamed',
            description:
              'A team has learned to inflate the activation metric you set without actually helping users. Numbers look great. What now?',
            options: [
              { text: 'Investigate the incentive and redefine the metric', xp: 20, feedback: 'When a measure becomes a target it stops measuring — fix the incentive.' },
              { text: 'Add five more metrics to compensate', xp: 7, feedback: 'More dashboards won’t fix a broken incentive.' },
              { text: 'Celebrate the number going up', xp: 2, feedback: 'Cheering a gamed metric rewards exactly the wrong behavior.' },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Data Scientist',
    difficulty: 'Intermediate',
    description:
      'Turn messy data into decisions. Build models responsibly and communicate uncertainty to people who act on your numbers.',
    roles: [
      {
        title: 'Intern',
        blurb: 'Foundations first. Respect the data, keep your work reproducible, and question surprises.',
        questions: [
          {
            title: 'A messy CSV lands on your desk',
            description:
              'A stakeholder sends you a raw export and asks for "insights by Friday." What is your first step?',
            options: [
              { text: 'Profile the data and document its quirks first', xp: 20, feedback: 'Understanding the data before modeling saves you from garbage-in conclusions.' },
              { text: 'Drop every row with a missing value and move on', xp: 7, feedback: 'Sometimes fine, but blind deletion can bias your sample badly.' },
              { text: 'Load it and start training a model right away', xp: 5, feedback: 'Skipping exploration means your model learns the mess, not the signal.' },
            ],
          },
          {
            title: 'Your notebook is a mess',
            description:
              'Your analysis works, but the notebook is a tangle of out-of-order cells. A colleague asks you to share it. What do you do?',
            options: [
              { text: 'Refactor into clear, rerunnable steps before sharing', xp: 20, feedback: 'Reproducibility is the difference between an analysis and a guess.' },
              { text: 'Send it as-is; it ran for you', xp: 6, feedback: 'If only you can rerun it, the result isn’t trustworthy.' },
              { text: 'Delete the cells that errored to clean it up', xp: 3, feedback: 'Hiding errors hides the bugs that produced them.' },
            ],
          },
          {
            title: 'A surprising result',
            description:
              'Your query shows a metric jumped 300% overnight. It would be a great headline. What do you do?',
            options: [
              { text: 'Sanity-check the pipeline before believing it', xp: 20, feedback: 'Surprising results are usually bugs until proven otherwise.' },
              { text: 'Report it immediately as a finding', xp: 5, feedback: 'Announcing an unverified surprise can send the team chasing a glitch.' },
              { text: 'Tweak parameters until it looks normal again', xp: 2, feedback: 'Massaging output to fit expectations is how you fool yourself.' },
            ],
          },
        ],
      },
      {
        title: 'Junior',
        blurb: 'You own models end to end. Pick honest metrics and tell stakeholders the truth, uncertainty and all.',
        questions: [
          {
            title: 'Suspiciously perfect accuracy',
            description:
              'Your churn model scores 99.8% accuracy on the test set. The stakeholders are thrilled. Something feels off. What do you do?',
            options: [
              { text: 'Check for data leakage before celebrating', xp: 20, feedback: 'Sharp instinct. Near-perfect accuracy usually means a leaked feature, not a great model.' },
              { text: 'Add more features to push it to 100%', xp: 3, feedback: 'You are chasing a metric that is already broken. Diagnose first.' },
              { text: 'Ship it — the numbers speak for themselves', xp: 0, feedback: 'Deploying a leaky model erodes trust when it fails in production.' },
            ],
          },
          {
            title: 'Imbalanced classes',
            description:
              'Only 2% of transactions are fraudulent, yet your model reports 98% accuracy by predicting "not fraud" every time. How do you proceed?',
            options: [
              { text: 'Switch to precision/recall and resample appropriately', xp: 20, feedback: 'Correct. With rare events, accuracy is misleading; recall on the minority class is what matters.' },
              { text: 'Drop the non-fraud rows to balance the data', xp: 8, feedback: 'Undersampling can help, but throwing away most data loses signal — use it carefully.' },
              { text: 'Report the 98% accuracy to the team', xp: 0, feedback: 'That number hides a model that catches no fraud at all.' },
            ],
          },
          {
            title: 'The stakeholder wants a single number',
            description:
              'An executive asks, "So will revenue go up next quarter — yes or no?" Your forecast has a wide confidence interval. What do you say?',
            options: [
              { text: 'Give the estimate with its range and key assumptions', xp: 20, feedback: 'Honest and useful. Communicating uncertainty lets leaders plan for the downside.' },
              { text: 'Say the data is inconclusive and decline to answer', xp: 8, feedback: 'Technically safe, but unhelpful. A ranged estimate beats a shrug.' },
              { text: 'Give a confident single number they can act on', xp: 5, feedback: 'Decisive, but false precision can lead to costly bets on shaky ground.' },
            ],
          },
        ],
      },
      {
        title: 'Senior',
        blurb: 'You own impact and ethics. Watch for drift, guard against harm, and know when not to build.',
        questions: [
          {
            title: 'Biased training data',
            description:
              'Your hiring-screen model performs worse for one demographic group because historical data was skewed. Launch is in a week. What now?',
            options: [
              { text: 'Pause launch, audit fairness, and rebalance the data', xp: 20, feedback: 'Responsible. Shipping a biased model causes real harm and legal risk.' },
              { text: 'Remove the sensitive attribute and assume it’s fixed', xp: 9, feedback: 'Bias hides in proxy features; dropping one column rarely solves it.' },
              { text: 'Launch and monitor for problems afterward', xp: 4, feedback: 'Monitoring is good, but knowingly shipping bias first is not.' },
            ],
          },
          {
            title: 'The model is decaying',
            description:
              'A model that performed well at launch is quietly getting worse in production as the world shifts. How do you handle it?',
            options: [
              { text: 'Set up drift monitoring and a retraining plan', xp: 20, feedback: 'Models rot as the world shifts; senior data scientists plan for drift.' },
              { text: 'Retrain it once and assume it’s fixed', xp: 7, feedback: 'A one-off retrain ignores that drift will return.' },
              { text: 'Wait for someone to complain', xp: 3, feedback: 'By the time users complain, bad decisions have already shipped.' },
            ],
          },
          {
            title: 'An exec wants a model you doubt',
            description:
              'Leadership wants a model that scores people in a way you believe is unethical and risky. What do you do?',
            options: [
              { text: 'Raise the risks clearly and propose an alternative', xp: 20, feedback: 'Senior judgment includes saying when not to build.' },
              { text: 'Quietly slow-walk it without explaining', xp: 6, feedback: 'Passive resistance leaves the real risk undiscussed.' },
              { text: 'Build it; the ethics aren’t your call', xp: 4, feedback: 'Deferring all ethics upward abdicates your expertise.' },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Cybersecurity Analyst',
    difficulty: 'Advanced',
    description:
      'Defend systems from threats. Detect, contain, and respond under pressure while keeping the business running.',
    roles: [
      {
        title: 'Intern',
        blurb: 'Watching the alerts. Triage signal from noise and stay curious without causing outages.',
        questions: [
          {
            title: 'A flood of alerts',
            description:
              'Your console shows hundreds of mostly low-priority alerts. There may be something real in there. Where do you start?',
            options: [
              { text: 'Triage by severity and tune the noisiest rules', xp: 20, feedback: 'Signal management is the heart of a healthy security operation.' },
              { text: 'Work through them top to bottom', xp: 7, feedback: 'Without triage, a critical alert waits behind trivia.' },
              { text: 'Mute the noisy ones so you can focus', xp: 3, feedback: 'Muting before understanding can silence a real attack.' },
            ],
          },
          {
            title: 'An unfamiliar process',
            description:
              'You notice a process running on a server that you don’t recognize. Nothing seems broken. What do you do?',
            options: [
              { text: 'Research it and ask a senior before acting', xp: 20, feedback: 'Curiosity plus caution is exactly right for an analyst.' },
              { text: 'Kill it immediately to be safe', xp: 7, feedback: 'It might be critical; investigate before you disrupt.' },
              { text: 'Assume it’s fine since nothing broke', xp: 3, feedback: 'Quiet doesn’t mean safe; dormant malware is still malware.' },
            ],
          },
          {
            title: 'An urgent unlock request',
            description:
              'Someone calls claiming to be an executive, stressed and demanding you unlock their account right now. What do you do?',
            options: [
              { text: 'Verify identity through the proper channel first', xp: 20, feedback: 'Social engineering preys on the urge to be helpful.' },
              { text: 'Ignore the request entirely', xp: 5, feedback: 'Security shouldn’t block legitimate work; follow the process, don’t stonewall.' },
              { text: 'Unlock it since they sound senior and stressed', xp: 2, feedback: 'Urgency is the attacker’s favorite tool.' },
            ],
          },
        ],
      },
      {
        title: 'Junior',
        blurb: 'You respond to live incidents. Contain fast, investigate carefully, and don’t silence alarms.',
        questions: [
          {
            title: 'Phishing in the inbox',
            description:
              'An employee reports a convincing email asking them to "verify credentials." A few colleagues may have already clicked. What is your first move?',
            options: [
              { text: 'Contain it: reset affected credentials and block the sender', xp: 20, feedback: 'Textbook containment — stop the bleeding before investigating the full scope.' },
              { text: 'Email everyone telling them not to click', xp: 10, feedback: 'Awareness helps, but it does not protect accounts already compromised.' },
              { text: 'Wait to see if anything bad actually happens', xp: 0, feedback: 'Waiting hands the attacker time to move laterally. Act now.' },
            ],
          },
          {
            title: 'Unusual outbound traffic',
            description:
              'A server is sending large encrypted payloads to an unknown host at 3 a.m. nightly. It could be exfiltration or a backup job. How do you investigate?',
            options: [
              { text: 'Isolate the host and analyze the traffic before concluding', xp: 20, feedback: 'Right balance — contain the risk while you confirm whether it is malicious.' },
              { text: 'Immediately shut down the entire network', xp: 6, feedback: 'Overkill that could cause an outage. Isolate the host, not the business.' },
              { text: 'Whitelist the destination to stop the alerts', xp: 0, feedback: 'You just silenced a possible breach. Never quiet an alarm before you understand it.' },
            ],
          },
          {
            title: 'The critical patch',
            description:
              'A severe vulnerability is disclosed for software running on your payment systems. Patching requires a maintenance window during business hours.',
            options: [
              { text: 'Risk-assess, apply mitigations, then schedule an urgent patch', xp: 20, feedback: 'Mature response — reduce exposure immediately, then patch with a clear plan.' },
              { text: 'Patch instantly in production with no testing', xp: 7, feedback: 'Speed matters, but an untested patch on payments can cause its own outage.' },
              { text: 'Wait for the next monthly window', xp: 0, feedback: 'A known critical flaw on payment systems cannot wait weeks.' },
            ],
          },
        ],
      },
      {
        title: 'Senior',
        blurb: 'You run incident command. Coordinate across the business and build a culture that reports, not hides.',
        questions: [
          {
            title: 'Ransom note on the screen',
            description:
              'Several machines display a ransomware demand. Backups exist but their integrity is unverified. Leadership wants the fastest path back to normal.',
            options: [
              { text: 'Isolate, verify clean backups, then restore methodically', xp: 20, feedback: 'Correct. Restoring from unverified backups can reinfect everything you just recovered.' },
              { text: 'Restore from backups immediately without checks', xp: 6, feedback: 'Fast, but unverified backups may carry the same payload back in.' },
              { text: 'Pay the ransom to save time', xp: 2, feedback: 'Payment funds attackers and rarely guarantees clean recovery.' },
            ],
          },
          {
            title: 'A breach with legal exposure',
            description:
              'You confirm a breach that exposed customer data and likely triggers disclosure laws. How do you proceed?',
            options: [
              { text: 'Follow the incident-response plan and loop in legal and comms early', xp: 20, feedback: 'Major incidents are cross-functional; senior analysts coordinate.' },
              { text: 'Contain it quietly and hope it stays internal', xp: 4, feedback: 'Concealing a reportable breach compounds the legal risk.' },
              { text: 'Post about it publicly before the facts are clear', xp: 3, feedback: 'Premature disclosure can be as damaging as silence.' },
            ],
          },
          {
            title: 'Building security culture',
            description:
              'Phishing clicks keep happening across the company. How do you reduce them for good?',
            options: [
              { text: 'Run blameless post-mortems and practical training', xp: 20, feedback: 'Lasting security is cultural, not just technical.' },
              { text: 'Buy another tool and call it solved', xp: 6, feedback: 'Tools without habits leave the human gap wide open.' },
              { text: 'Punish whoever clicked the phishing link', xp: 2, feedback: 'Blame drives reporting underground, making you blinder.' },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'UX Designer',
    difficulty: 'Beginner',
    description:
      'Shape how products feel to use. Advocate for users while balancing business goals and technical reality.',
    roles: [
      {
        title: 'Intern',
        blurb: 'Learning to see. Start from the problem, treat critique as fuel, and test your assumptions.',
        questions: [
          {
            title: 'A vague design request',
            description:
              'A product manager asks you to "make the dashboard nicer." That’s the whole brief. What do you do first?',
            options: [
              { text: 'Ask what problem and which users we’re solving for', xp: 20, feedback: 'Good design starts with the question, not the pixels.' },
              { text: 'Start mocking up screens immediately', xp: 6, feedback: 'Polished pixels for the wrong problem waste everyone’s time.' },
              { text: 'Wait for fully detailed instructions', xp: 4, feedback: 'Designers shape ambiguity; don’t just wait to be told.' },
            ],
          },
          {
            title: 'Critique on your first mockup',
            description:
              'In your first design review, the team picks apart choices you were proud of. How do you respond?',
            options: [
              { text: 'Listen, ask why, and iterate', xp: 20, feedback: 'Critique is fuel; the best designers mine it for insight.' },
              { text: 'Throw it out and restart from scratch', xp: 7, feedback: 'Overreacting to feedback loses the good with the bad.' },
              { text: 'Defend every choice you made', xp: 3, feedback: 'Treating critique as an attack stalls your growth.' },
            ],
          },
          {
            title: 'Assuming what users want',
            description:
              'You have a strong hunch about what users need for a new feature, and a tight timeline. What do you do?',
            options: [
              { text: 'Test the assumption with a few real users', xp: 20, feedback: 'Five users will teach you more than a day of guessing.' },
              { text: 'Ask the engineers what they’d prefer', xp: 6, feedback: 'Engineers aren’t your users; ask the people who’ll use it.' },
              { text: 'Trust your gut; you’re the designer', xp: 5, feedback: 'Your intuition is a hypothesis, not a verdict.' },
            ],
          },
        ],
      },
      {
        title: 'Junior',
        blurb: 'You own real flows. Champion users against pressure and ground decisions in evidence.',
        questions: [
          {
            title: 'The HiPPO redesign',
            description:
              'The CEO loves a bold homepage they sketched, but it buries the primary action users came for. They expect you to build their vision. How do you respond?',
            options: [
              { text: 'Propose a quick usability test to compare both directions', xp: 20, feedback: 'Smart diplomacy — let evidence, not hierarchy, settle the debate.' },
              { text: 'Refuse and redesign it your own way', xp: 6, feedback: 'You may be right, but bypassing stakeholders erodes the trust you need to influence them.' },
              { text: 'Build exactly what the CEO drew', xp: 5, feedback: 'Avoids conflict today, but shipping a design that hurts users is your responsibility too.' },
            ],
          },
          {
            title: 'Users keep abandoning the form',
            description:
              'Analytics show 60% of users abandon your 14-field signup form. Marketing wants every field for lead data. What do you do?',
            options: [
              { text: 'Cut to essential fields and collect the rest progressively', xp: 20, feedback: 'Exactly right — fewer fields up front lift completion; gather the rest once users are committed.' },
              { text: 'Keep all fields but add a progress bar', xp: 9, feedback: 'A progress bar helps, but it does not fix a form that simply asks for too much.' },
              { text: 'Make every field required so the data is complete', xp: 2, feedback: 'That will push abandonment even higher. Friction is the enemy of conversion.' },
            ],
          },
          {
            title: 'Designing without research',
            description:
              'You have been asked to design a feature for a user group you have never spoken to, and there is no time budgeted for research. How do you proceed?',
            options: [
              { text: 'Run lightweight research — a few interviews or a survey', xp: 20, feedback: 'Even small research beats assumptions. A handful of conversations reshapes a design.' },
              { text: 'Borrow patterns from a competitor’s product', xp: 8, feedback: 'Patterns are a starting point, but competitors may have different users and goals.' },
              { text: 'Design from your own intuition and ship', xp: 4, feedback: 'Designing for a group you do not understand is how products miss their audience.' },
            ],
          },
        ],
      },
      {
        title: 'Senior',
        blurb: 'You design the system, not just the screen. Scale consistency and prove design’s impact.',
        questions: [
          {
            title: 'Accessibility vs. the deadline',
            description:
              'Your beautiful new color scheme fails contrast checks for low-vision users. Adjusting it slightly dulls the look the marketing team loves.',
            options: [
              { text: 'Find an accessible palette that keeps the brand feel', xp: 20, feedback: 'The best designers treat accessibility as a constraint that sharpens creativity, not a tax.' },
              { text: 'Add an accessibility toggle as a separate mode', xp: 9, feedback: 'Better than nothing, but a separate mode signals accessibility was an afterthought.' },
              { text: 'Ship the pretty version; fix accessibility later', xp: 3, feedback: 'Excluding users is never a "later" item. Accessibility is part of done.' },
            ],
          },
          {
            title: 'Inconsistent UI everywhere',
            description:
              'As the product grew, every screen drifted into its own style. Users complain it feels disjointed. What do you do?',
            options: [
              { text: 'Build a shared design system with the team', xp: 20, feedback: 'Systems scale consistency far beyond one-off screens.' },
              { text: 'Fix each screen by hand as you spot it', xp: 7, feedback: 'Manual fixes never catch up to a growing product.' },
              { text: 'Let each squad design their own way', xp: 3, feedback: 'Local freedom becomes global incoherence for users.' },
            ],
          },
          {
            title: 'Proving design’s impact',
            description:
              'Leadership questions the return on design investment ahead of budget planning. How do you make the case?',
            options: [
              { text: 'Tie design work to user and business metrics', xp: 20, feedback: 'Senior designers prove value in outcomes, not opinions.' },
              { text: 'Point to how polished the product looks', xp: 5, feedback: 'Aesthetics matter, but unmeasured beauty won’t win budget.' },
              { text: 'Assume good design speaks for itself', xp: 4, feedback: 'Unmeasured impact is invisible to the people who fund you.' },
            ],
          },
        ],
      },
    ],
  },
];

// ------------------------------------------------------------
// Seed runner
// ------------------------------------------------------------
async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Clear career content only — the users table (real accounts) is
    // preserved. Truncating careers cascades to user_progress and
    // user_decisions, so old per-career history is reset, but logins stay.
    await client.query(
      'TRUNCATE user_role_progress, user_decisions, user_progress, scenario_options, scenarios, career_roles, careers RESTART IDENTITY CASCADE'
    );

    // Ensure a demo user exists (idempotent) for the single-user fallback.
    const userResult = await client.query(
      `INSERT INTO users (name, email) VALUES ($1, $2)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [demoUser.name, demoUser.email]
    );
    const userId = userResult.rows[0].id;
    console.log(`✓ Demo user ready (id=${userId})`);

    let roleCount = 0;
    let questionCount = 0;
    let optionCount = 0;

    for (const career of careers) {
      const careerResult = await client.query(
        'INSERT INTO careers (title, description, difficulty) VALUES ($1, $2, $3) RETURNING id',
        [career.title, career.description, career.difficulty]
      );
      const careerId = careerResult.rows[0].id;

      let rolePosition = 0;
      for (const role of career.roles) {
        const roleResult = await client.query(
          'INSERT INTO career_roles (career_id, title, blurb, position, pass_score) VALUES ($1, $2, $3, $4, $5) RETURNING id',
          [careerId, role.title, role.blurb, rolePosition++, 80]
        );
        const roleId = roleResult.rows[0].id;
        roleCount++;

        let qPosition = 0;
        for (const question of role.questions) {
          const scenarioResult = await client.query(
            'INSERT INTO scenarios (career_id, role_id, title, description, position) VALUES ($1, $2, $3, $4, $5) RETURNING id',
            [careerId, roleId, question.title, question.description, qPosition++]
          );
          const scenarioId = scenarioResult.rows[0].id;
          questionCount++;

          for (const opt of question.options) {
            await client.query(
              'INSERT INTO scenario_options (scenario_id, option_text, xp_reward, feedback) VALUES ($1, $2, $3, $4)',
              [scenarioId, opt.text, opt.xp, opt.feedback]
            );
            optionCount++;
          }
        }
      }
      console.log(`✓ Seeded career: ${career.title} (${career.roles.length} roles)`);
    }

    await client.query('COMMIT');
    console.log(
      `\nDone. ${careers.length} careers, ${roleCount} roles, ${questionCount} questions, ${optionCount} options.`
    );
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
