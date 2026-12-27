# Running med school in SetATime

You already had every piece. What was missing was a container — something
that holds "the research paper" as one thing instead of as seven unrelated
tasks scattered across the Hold, the week board, and today's plan.

That container is **Projects**. This doc is the operating manual.

## The layers, top to bottom

| Layer | Answers | Where |
|---|---|---|
| North Stars | Who am I becoming? | All → North Stars |
| **Projects** | What outcomes am I steering? | **All → Projects** |
| Week board | What moves those this week? | Today → This week |
| Today's plan | What am I doing today? | Today → Today's plan |
| Underway | What am I doing *right now*? | All → Underway |

Each layer feeds the one below it. You should almost never add work at
the bottom without it having come from somewhere above — the exception is
Hold, which exists precisely so you can capture without deciding.

## Setup — once a term, about 20 minutes

Make one project per real thing:

- **One per course block.** Kind: `Course`. The risk here is falling
  behind on a calendar you don't control.
- **Step 1.** Kind: `Board prep`. The risk is that it's never urgent, so
  it never starts. Give it a next action that is embarrassingly small.
- **The research project.** Kind: `Research`. The risk is stalling
  silently for six weeks between PI emails.
- **Each org/clinical commitment you actually said yes to.** Kind:
  `Clinical`. The risk is double-booking.
- **One for compliance modules.** Kind: `Compliance`. The risk is pure
  forgetting — small effort, hard deadline, real consequences.

Then put every date you don't control into **Milestones**: exam dates,
module deadlines, IRB submission, abstract cutoffs. This is the only part
that takes real work, and you only do it once per term.

## Getting your calendars in

Everything you don't control — VITALS, work, personal — is already
aggregated in Calendar on your Mac. SetATime reads the same feeds, rather
than trying to talk to each system itself.

### Subscribe by link — do this one

A subscription keeps itself current. Change something in VITALS and it
reaches SetATime the same way it reaches your Mac, with nothing to
remember.

In Calendar: right-click a subscribed calendar in the sidebar → **Get
Info** → copy the URL. Then in SetATime: sync panel in the header →
**Import calendars** → paste it under *Subscribe by link* → **Add**.

Subscribed calendars refresh when you open the app, at most twice an
hour, and there is a **Refresh now** button when you want it immediately.
You are as current as Calendar is — the school's feed updates on its own
schedule, so neither of you gets changes the moment they are made.

**A calendar link is a password.** It usually needs no login, so anyone
holding it can read that calendar. Don't paste one into a shared
document, and if one leaks, regenerate it at the source.

Your own iCloud calendar has no link until you publish it: right-click →
Share Calendar → Public Calendar. Subscribed calendars like VITALS can't
be republished from iCloud, which is exactly why you point SetATime at the
original feed instead of trying to mirror what iCal shows.

### Or import a file

For a calendar with no link — or when you just want a snapshot — select it
in Calendar, **File → Export → Export**, and pick the file (or several at
once) in the same sheet. The file name becomes the calendar name.

A file import is a snapshot and will not update itself. The sheet marks
each calendar *subscribed* or *from a file* so you can tell which is
which.

### What it does with repeats

A weekly lecture is expanded into the actual sessions, a week your school
cancelled is left out, and a session that moved shows at its new time
only. Free or tentative holds are skipped — they are not commitments and
should not block planning.

Each calendar gets its own colour and keeps it, so a glance at the week
tells you which commitments are school and which are not.

**Refreshing and re-importing are the same operation.** Either one updates
what moved, removes what was cancelled, and leaves alone anything you put
on the grid yourself, any other calendar, and anything outside the window.
Doing it twice changes nothing. A feed that fails leaves your existing
sessions exactly where they were and says what went wrong.

The point of all this is the next section: once your real week is on the
grid, *Plan the day* fills the gaps around it instead of pretending you
have a free afternoon.

## The rhythm

**Sunday, ~10 minutes.** Open the Projects tab and walk it top to bottom.
For each project ask one question: *what moves this next week?* Put the
answers on the week board and tag each with its project. Anything you
can't honestly fit, drop — the drop counter exists to make that a win.

**Every morning, ~2 minutes.** Promote from the week board into today's
1/3/5. A rule of thumb that keeps the week survivable:

- **Big** goes to the nearest deadline.
- One **Medium** goes to whichever project would otherwise stall.
- **Smalls** are where compliance modules go to die quietly.

**In the moment.** The capture bar at the bottom of every screen logs to
Hold. Don't sort it there — sort it Sunday. Hold is the pressure valve;
the board is the plan.

**When you can't start.** All → Underway. Two minutes counts. A project
with a next action already written down is one you can start without
deciding anything first — that's the entire reason the field exists.

## Brain dump — when your head is full

Second card on Today. Say everything that's on your mind, in any order, for
as long as you need — then **Sort into tasks**. The AI splits the ramble into
separate tasks and files each one: school, clinical, research, work, admin,
health, personal, or other.

Nothing is kept until you've looked. You get the list grouped by category;
fix a wording, move one to a different category, delete what's not a task,
then **Keep**. They land in the Hold, tagged, ready for Triage or a block.

**Talking.** In Chrome or Safari there is a **Talk** button; it keeps
listening through pauses until you press Stop, because thinking out loud has
gaps. Firefox has no built-in speech recognition, so there it's the text box
with your own dictation: hold the Wispr Flow key, or tap the keyboard mic on
your phone. Either way the words go into the same box.

**Your words are safe.** The draft is saved as you go, survives a reload,
and is only cleared once the tasks are kept. If sorting fails it says why —
a dropped connection, the sync key not connected, the AI declining — and
leaves the text where it was.

A dump with nothing actionable in it ("I'm just tired today") comes back
empty, and that's a fine outcome. Not everything in your head is a task;
getting it out is the point.

## Deciding, instead of hoping

A block on the grid says when you intend to do something. It says nothing
about whether you mean it, and a week of hopes looks exactly like a week of
decisions until the week is over.

**Locking** is the difference. To lock a block you have to name the
alternative you are declining. That is the whole mechanic: a thing is only
decided once the other options stop being quietly available, and writing
one down is what makes that happen. Everything else in the flow — the
scene, the one word for how it will feel, what done looks like, and what
stands in the way — helps, and can be skipped.

A locked block is ringed on the calendar. Nothing else is dimmed: an
undecided week should not read as a failure, it should read as undecided.

### The nightly round

One card on Today, two halves, about a minute:

1. **Answer for yesterday.** Each of yesterday's blocks gets one tap — did
   it, partly, didn't. Locked *and* unlocked alike, because the point is
   the comparison.
2. **Decide on tomorrow.** Lock one to three. Not more. Locking everything
   makes locking mean nothing, so the prompt stops asking once the day has
   three.

### What it is for

"Can I trust myself on this?" is an empirical question, and introspection
answers it badly. After a couple of weeks the card tells you how often
locked blocks held against how often hoped-for ones did.

If locked runs far ahead, you have learned what your own certainty feels
like from the inside, and you can tell it apart from wishing. If the two
run level, locking is not yet doing anything — the answer is to lock
fewer things and mean them, not to lock more.

The number stays hidden until there are at least three answers on each
side. A follow-through rate built on two blocks is noise, and noise
presented as insight is how a tool stops being believed.

### One deliberate departure

Picturing the finished thing in warm detail is a popular instruction and a
counterproductive one: imagining success tends to deliver part of the
reward in advance and takes the energy out of starting. So the last step
asks for what done looks like **and**, immediately, what stands in the
way. Contrast, not daydream.

## Mapping a lecture

**All → Mind maps**, or **Map it** on any row of the Lectures page — that
seeds a map with the lecture's title already at the centre.

The rule of the surface is that you never place anything. You type, and it
lays itself out:

- **Tab** — new branch off whatever's selected
- **Enter** — new sibling
- **Shift+Tab** or **[** — move it out a level · **]** — move it in
- **Delete** — remove it and everything under it

Every move has a button too, so it works one-handed on a phone.

Use it in the ten minutes *after* a lecture, while the shape is still in
your head — that's the window this exists for. A map isn't notes; it's the
skeleton you hang notes on, and if it takes longer than the gap between
sessions it won't happen.

### Labels instead of lecture tags

Tap **Label** in the bar and type whatever you want — "Lec 4", "Week 2",
"Exam 1". Everything you type from then on carries it, and labels already in
the tree are offered as one-tap suggestions. There is no list to pick from
and no lecture to keep track of.

Labels do everything lecture tags did: the **Label** strip filters the
canvas, **Export → Include** prints one label's material, and **Split pages
by → Labels** gives each one its own pages. Maps tagged before labels
existed keep working — a lecture title reads as a label until you type over
it.

### One tree per course

**Map it** on a lecture row no longer starts a fresh map. It opens that
course's tree, adds the lecture as a **section** inside it, and makes it the
**working lecture** — so everything you type next is tagged to that session
without you doing anything.

That is the whole trick behind the big picture. One tree holds the course;
each lecture's material lives inside it under whatever heading it actually
belongs to, not under the date it happened to be taught. Later you can pull
one session back out:

- The **Lecture** strip filters the canvas. Everything outside the chosen
  lecture dims rather than vanishing, so you see your part *and* where it
  sits.
- **Export → Include** prints just that lecture's nodes, plus the branches
  above them for context. The file is named after both.

Maps you made before this existed aren't stranded: **Move into another map**
on the list folds one into another. Its nodes move across and become a
section, nothing is copied, and the old map goes away.

### Fitting a big tree on screen

Two controls, and they do different things.

**Roomy / Compact / Tight**, next to the depth buttons, changes how
tightly the tree packs. It takes out blank space only — **the text stays
exactly the same size**. Columns also pull in to fit what is actually in
them rather than reserving room for the longest label you could have
typed. On a course-sized tree Tight is around 20% shorter and 15%
narrower than Roomy with nothing shrunk.

That is the difference from **zoom**, at the bottom right: zoom scales
everything, so a big tree gets small and stops being readable. Reach for
density first, and zoom only once density has run out.

Density is stored per device, not per map, because the right answer
depends on the screen in front of you — the same course map wants Tight
on a laptop and Roomy on a monitor. It does not change the PDF, which has
its own spacing tuned for paper.

**⤢ Full** in the map's header hides everything else — the navigation bar, the
bar at the bottom, and on a desktop browser its own chrome too. **Esc**
or **⤡ Exit** comes back. On an iPad the browser will not give up its own
chrome, so you get the app's space back but not Safari's.

### Colouring lectures so you can see them overlap

The row of pills next to the depth buttons — **Branch / Section / Label** —
decides what colour means on this map. It is stored per map, so a
single-lecture map and the course tree can answer differently.

**Branch** is how it always worked: colour comes from which top-level
branch a node sits under.

**Section** is the default. Select a section, tap **Colour**, pick one, and
that section plus everything beneath it takes it. A colour set further
down overrides the one above, so a sub-topic can have its own without
leaving its section. **Clear** goes back to inheriting. With no colours
set anywhere it falls through to the branch rule, so an untouched map
looks exactly as it did.

This shows **territory** — where each lecture's material lives in the
tree.

**Label** colours each node by its own label instead, wherever it sits. If
you are in Lecture 7 and add detail into a branch you built during
Lecture 3, Section mode paints it Lecture 3's colour because that is
whose section it is in; Label mode paints it Lecture 7's. So Label is the
one that shows **reinforcement** — the places two lectures have both
touched the same part of the tree. Flipping between the two is worth
doing before an exam: Section tells you what a lecture covered, Label
tells you what keeps coming back.

Whatever is on screen is what prints. A label keeps the same colour in a
focused or spliced export as in the whole map, so "Lec 4 is the cyan one"
stays true across every PDF.

#### Six colours, and why not more

The palette has six, chosen by measuring: they were picked to maximise how
far apart the closest pair is, then checked against both the white canvas
and the dark one. The six that shipped before were much worse than they
looked — indigo and violet were, measurably, the same colour.

Past six labels, the rest stay grey rather than starting the palette
again, because two lectures sharing a colour is worse than one having
none. If you have more lectures than that, use Section colours to pin the
handful you actually want to compare.

Colour is never the only signal. No six hues survive red-green colour
blindness — that is a limit of the eye, not of the palette — so the strip
above the canvas names every colour, and each node still carries its own
text.

### Finding your way around a big tree

Four controls, all in the strip under the title or the bar at the bottom:

- **1 / 2 / 3 / ∞** — show that many levels. Depth 2 is the big picture;
  ∞ opens everything.
- **Find in map** — type and the matches light up while everything else
  dims, opening whatever was collapsed on the way. Clearing it puts the
  shape straight back.
- **Focus** — treat the selected node as the root, with a breadcrumb back
  out. This is how you work on one lecture without the other nine on screen.
- **Section** — mark a node as a category. Sections get their own heading on
  the canvas and their own page in the PDF, so you choose where the splits
  fall instead of always getting one page per top-level branch.

**Scaffold** drops a standard shape under the selected node — Pathophysiology
/ Clinical features / Investigations / Management / Complications, and three
others. Most topics take the same shape and retyping those headings is what
stops a map getting made.

Sibling order is yours: **↑ / ↓** in the bar, or **Alt+↑ / Alt+↓**.

#### Seeing and adding one

A node carrying a note shows an amber **≡** at its top-right corner. **Hover
it and the whole note appears** in a card below the node — no clicking, no
selecting, no reading the footer.

Three ways in, so there is always a short one:

- **Click the ≡** on a node that has a note — opens it for editing.
- **Hover any node without one** and a faint **+≡** appears. Click it to
  start a note there.
- **Press N** with a node selected. (It does nothing while you are
  renaming, so it still types an `n` there.)

On a touchscreen there is no hover, so the **≡** is a real button: tap it to
read and edit. The **+≡** shows on whichever node is selected, which is the
touch way in.

### Where a general note goes

A remark that's true of *all* the types of something is **not** a sibling of
those types. Filing it beside them is the mistake the tree makes easiest:
on screen it reads as one more type, and on paper it gets its own writing
lane exactly like a type does.

The test: **"is this a kind of the thing above it?"** Allergic asthma is a
kind of asthma. "All types involve reversible airflow obstruction" is not.

So put it on the heading (see above for the three ways in). It prints under
that heading and *above* its children, in grey, with no writing lane of its
own — it reads as a remark about the heading rather than as another branch.

Three shapes worth telling apart, because only the first is a note:

- **A property of the parent** — "all types share reversible obstruction".
  That's a note on the parent.
- **An axis every type answers differently** — "age of onset" feels general
  but each type has its own answer, so it's a child *under each type*, or
  honestly a table, which a tree is bad at.
- **A shared sub-topic with substance under it** — `Shared pathophysiology`
  with children of its own genuinely *is* a child; it earns its place
  because there's structure beneath it.

### Dragging a node somewhere else

Drag a node onto another to re-file it. **On a touchscreen, hold it first** —
about a third of a second — because the canvas pans in both directions and an
immediate drag would be indistinguishable from a swipe. With a mouse it just
drags.

Where you let go decides what happens, and the indicator tells you before you
commit:

- **Middle of the box** — becomes a child of it. A ring appears around the
  target.
- **Near its top or bottom edge** — becomes its sibling above or below. A
  line appears on that side.

Dropping a node inside itself is refused, so a branch can never be cut off
from the root. Nothing shows and nothing moves. Drag near the edge of the
canvas and it scrolls, so the destination doesn't have to be on screen when
you start. `Cmd/Ctrl+Z` undoes a move like anything else.

### If you delete something you didn't mean to

**Delete removes the node and everything under it.** That is what it has
always done, but now it says so first: deleting anything with children asks,
and tells you how many nodes are going.

Three ways back, in the order you'd reach for them:

- **Undo** — `Cmd/Ctrl+Z`, or the ↶ button. `Cmd/Ctrl+Shift+Z` redoes.
  Covers the current session.
- **History** (in the map's header) — restore points kept *on this device*,
  written before anything destructive and every few minutes while you work.
  This survives a reload, and it survives the cloud copy being overwritten,
  which is the case undo can't help with. Restoring is itself undoable.
- **Deleted, but recoverable** — a deleted map's history outlives it, so the
  Maps list offers it back. It's only gone for good once you tap Forget.

**Export** does two things. **Copy as markdown outline** turns the map into
text, so it can become the spine of a chart note or a set of cards without
retyping anything. **Save PDF** turns it into paper.

### Printing a map to annotate

The PDF is built for writing on, not for looking at — the point is to open
it in GoodNotes or Notability and fill the space with a pencil. On an iPad
the Save button opens the share sheet, so the file goes straight into the
notes app; everywhere else it downloads.

Three layouts, and the choice is really about how much you plan to write:

- **Overview** — the whole map on one page with wide margins. The shape at
  a glance. Good for a pre-read, or for a lecture you already know.
- **Roomy map** — the overview, then one page per unit with a ruled lane
  beside every node. You keep the structure *and* get real room. This is
  the default and the one to use during a lecture. Two or more units also
  get a contents page with page numbers.

**Split pages by** chooses what a unit is: **Sections** (the default),
**Top-level branches** (what maps did before sections existed), or
**Labels** (a page per label). The sheet tells you how many pages each
choice produces before you commit to it, and says so plainly if you pick
Sections on a map where nothing is marked yet.

**Writing pages** chooses how a unit is drawn. **Indented outline** is the
default and the one to use: full-width rows at full size, so nothing is ever
cut off however deep the branch goes. Hierarchy reads as indentation plus a
coloured rule down each level, which is easier to scan while someone is
talking. **Map** draws the branch as a tree beside the writing column, which
looks better but has to shrink to fit — at four levels deep that means about
a third size, and long labels get tight. The map picture is on page 1 either
way.

A node with no children never gets its own page — one lane on an empty
sheet is not worth the paper. It stays on the overview instead.
- **Worksheet** — no picture; every node becomes a heading over a block of
  ruled space. The most room per node. Use it when you're rebuilding a
  topic from scratch rather than annotating what you already mapped.

Short branches stretch to fill the page rather than leaving the bottom
blank, so a three-point branch gives you three deep lanes instead of three
shallow ones. Long ones carry on to a second page.

Long labels wrap rather than being cut off. Wrapping now breaks at hyphens
and slashes too, which matters more than it sounds: "Renin-angiotensin-
aldosterone" is a single 29-character token with no spaces, and a wrapper
that only breaks on spaces has nowhere to put it.

**Starred nodes get more room.** Tap **☆ High yield** on anything worth
writing a lot about; it prints with a marker in the margin and roughly
double the ruled lines.

**Every section page ends with a `Q:` line.** Write the question this
material answers while you are still in the room. Turning a heading into a
question is the cheapest thing that improves a first pass, because it makes
the next pass retrieval instead of re-reading.

### The whole map on page 1, then the writing pages

Tick **Whole map on page 1, full size** in the export sheet (on Roomy map
or Worksheet) and the PDF leads with the entire tree at full size —
nothing scaled, so nothing can be cut off — with the writing pages after
it at whatever paper you picked.

That is a single PDF with two page sizes, which is allowed and which
GoodNotes and Notability handle fine. The sheet tells you how big page 1
will be before you commit; collapse a level or two first if it is larger
than you want to scroll.

It is the one to use for a lecture: page 1 is the map you keep pinching
around to see where you are, and everything after it is where you write.

A printer would have to tile page 1, so leave the box unticked if the
plan is paper. Unticked, the first page is the map scaled onto a sheet as
before.

### Printing just one branch

Focus on a node, then **Export**: it offers that branch by default, printed
as a document in its own right — its own overview, its own sections, its own
filename. The branch keeps the colour it has on screen, so the printout and
the canvas still agree. Tap **Whole map** if you wanted the lot after all.

**Paper** matters more than it sounds: *iPad 4:3* fills the screen in a
notes app with no letterboxing, while Letter and A4 are the right choice if
the sheet is going to a printer. **Writing guides** are ruled lines, a dot
grid (better if you draw diagrams in the margin), or blank.

### Just the map, to annotate on the iPad

Pick **Overview** and **Paper → Fit to map**. Instead of squeezing the map
onto a sheet, it makes the sheet as big as the map: one page, nothing
scaled down, every label on one line, and generous white space around each
node to write in. The sheet tells you the size before you commit.

This is the right shape for a tablet, where you pinch and pan around a large
page — a printer would have to tile it. It is also the only export where
nothing can be cut off by construction, because nothing is ever shrunk.

If the size comes out bigger than you want, collapse a level or two with the
depth buttons first; the export prints whatever is expanded.

Whatever is collapsed on screen stays collapsed in the PDF — what you see
is what you print.

## Bringing lectures in from Echo Lecture Finder

The extension's content script already runs on this site, so it can hand its
data straight to the page. No file, no clipboard, and your secret key is
never involved.

Install the patch in `docs/echo-extension-patch.md`, reload the extension,
and open SetATime. A card appears saying what arrived; **nothing is written
until you press Import**.

What comes across:

- lecture titles, dates and courses
- **how long each one is**, which is what lets the planner size a block
- **the speed you watch at** — a 90-minute lecture at 1.5× is planned as 60
  real minutes, not 90
- **exam lists**, which SetATime had no way to know

Re-importing is safe and can be done as often as you like. Lectures match on
their Echo360 id: the feed owns titles, dates and durations, and **your pass
ticks always win**. A lecture that disappears from the feed is kept, so a
cancelled row cannot take your progress with it.

Only a brand-new lecture takes its pass count from the extension. Where the
extension knows when you last opened it, that becomes the pass date; where it
does not, the lecture is dated so it reads as due now — on the grounds that
work you can see is a smaller problem than work silently waiting.

## Weekly study — Qbanks, Anki, anything without a due date

These never finish and have no due date, so they cannot sit in the review
queue. They are a weekly target instead: open **Plan the day** and follow
"Set up weekly study", or reach it from the empty planner.

Give each one hours per week and how long a sitting should be. The planner
then fills a day **from what is due first, and tops the rest up from here** —
so a day with nothing due becomes Qbank time instead of an empty afternoon.

Weekly rather than daily so one bad Tuesday is absorbed by the rest of the
week instead of reading as a failure. When several are behind, the one
furthest behind is served first.

## Planning a day from the queue

**Plan the day** on Today turns the review queue into real calendar blocks.
It appears when something is due and hides itself when nothing is.

Tell it a window, how much study, and how long a sitting should be. It
reads your calendar for that day and works around whatever is already
there, leaving ten minutes either side. Then it lays the queue in, most
overdue first.

The point is what the blocks say. Not *"Study session 1 — identify
high-yield topics"*, which hands the decision straight back to you, but:

> **11:00 AM – 12:30 PM**
> Ischaemic heart disease · pass 2 · 9d overdue · 30m
> Renal tubular transport · pass 1 · 9d overdue · 1h

Nothing left to decide at 11:00. You open the thing it names.

Each sitting becomes one block, and each lecture inside it becomes a
sub-task at the minute it starts — so the block is also a checklist.

**Nothing is written until you press Add.** The preview updates as you
change the window or the hours, so you can see a day before you commit to
it. Once added, the blocks are ordinary calendar blocks: drag them, edit
them, delete them.

### What it does and does not decide

Which lectures, in what order, and how long each needs is **not guessed** —
it comes from the same spaced-repetition dates the Lectures view uses. A
first pass is the whole lecture; later passes are review and cost a third
each. A lecture that has had all three passes is not scheduled again.

What the planner decides is only where the sittings go.

## Arranging Today

Today has a lot on it, and which parts earn their place is personal. Tap
**Arrange** in the Today header to open the list of all twelve sections.

Each row gives you four moves:

- **↑ / ↓** — nudge it one position.
- **📌** — jump it straight to the top. Use this for the one or two you
  reach for constantly; with arrows alone it costs a tap per position,
  which is exactly the friction you can't afford on a bad day.
- **Shown / Tucked** — tucked sections live behind *show more on today*
  rather than disappearing. The disclosure always sits immediately above
  the first tucked thing, whatever order you choose.

The order syncs across your devices, so you arrange it once. **↺ Reset
order** puts it back.

A reasonable starting move: pin **Log a moment** to the top during a hard
block, so checking which state you're in is the first thing you see rather
than something you have to go looking for.

## The Activate now menu

The strip at the top of Today is the rescue menu — the strategies you
forget you have, on the day you most need them. **Map a lecture** is one
of them now: one tap from Today into Maps, for building the tree before
a lecture or filling in details after one.

### Rearranging it

Tap **Arrange** in the Activate now header. Same controls as Arrange
Today, because it is the same editor:

- **↑ ↓** move a strategy one place.
- **📌** sends it straight to the top — worth it when the thing you
  reach for most is sitting sixth.
- **Shown / Tucked** decides whether it is on the menu by default or
  behind "More strategies". Tucking is not hiding: one tap still
  reveals everything.
- **Reset menu** puts it back to how it shipped.

The arrangement syncs, so the order you settle on follows you to the
phone.

Two things worth knowing. **Surprise me** only picks from strategies
still on the menu, so tucking something does not stop it being offered
at random — tucked ones are still in the pool, because the whole point
of the die is to reach past your habits. And if you un-tuck everything,
the "More strategies" line disappears rather than offering to show you
nothing.

Worth doing once, early in a term: put the two or three you actually use
at the top and tuck the rest. A menu you scan past is a menu you stop
reading.

## When the problem is your state, not your plan

Two different failures get confused constantly, and they need opposite
responses:

| You are… | Looks like | Go to |
|---|---|---|
| **Hyper** | Racing, jaw tight, can't settle, scrolling without reading | Regulate → bring it down |
| **In the window** | Can think and feel at once; hard things feel hard, not impossible | Nothing to fix — Stuck, if you can't start |
| **Hypo** | Foggy, flat, staring, everything far away | Regulate → bring it up |

**Log it on Today** — the "Log a moment" card, under *show more on today*.
Each of the three cards lists the body cues, because the hard part is
recognising which one you're in, not tapping the button. Both ends feel
like "bad", and a calming exercise does nothing when you are already shut
down.

If you log hyper or hypo, your resets for that direction appear right
there. Tap one and it is recorded against the entry, so over time
**All → Regulate** shows which of your own moves you actually reach for —
`used 4×` beside the ones that are real rather than aspirational.

**Regulate is the library; Stuck is for inertia.** If you are in the
window and still not starting, that is a different problem and the Stuck
chips are the right tool. Each screen links to the other, so a wrong guess
costs one tap.

## When you can't make yourself start

All → Prediction Lab → **Rubicon**. Use it for the specific failure where you know
exactly what you should do and still don't begin — not for fear (that's
**Leap**) and not for a gut-check (**Quick**/**Deep**).

It walks the four action phases of the Rubicon model in order, because
running them out of order is what makes goals stall:

1. **Deliberate** — the wish, whose goal it actually is, and desirability
   × feasibility. If feasibility reads low, the model's answer is to
   *not* commit yet: shrink the wish first.
2. **Cross** — state it as a commitment and stop weighing. Deliberating
   and doing are different mindsets and the switch has to be deliberate.
3. **Plan** — the inner obstacle, then an if-then that answers it, with a
   real time and place.
4. **Shield** — what happens when something pulls you away.

The reflection, due the next day, closes it: how far you got, whether the
if-then actually fired, and whether the goal still feels like yours.

The second step is the one that does the work. A goal you can only
describe as someone else's, or as guilt, predicts weak follow-through
regardless of how good the plan underneath it is — so the honest answer
there saves you the next four steps. Backburner is still a legitimate
answer.

## The one rule

**Every active project has a next action, or a deadline within reach.**

If it has neither, the Projects tab marks it `stalled` and the tab badge
counts it. That isn't a scolding — it's the list telling you a decision is
overdue. You have exactly two honest responses:

1. Give it a next action, or
2. Move it to **Backburner** and stop paying rent on it.

Backburner is not failure. It's the difference between five projects you
are actually running and eleven you feel vaguely guilty about.

## Where projects show up

- **Projects tab** — the full board, milestones, status, next actions.
  The badge counts stalled projects.
- **Today → Coming due** — appears only when something is due within a
  week or has stalled. If nothing is pressing, the strip doesn't render.
- **Plan rows, week-board rows, Hold rows** — a small colored chip (or
  dot, on the dense week-board rows). Tap it to file or refile a task.
- **North Stars** — a project can declare which Star it serves, so the
  values layer connects to the daily one.

## Notes on the data

Every link is optional in both directions. `projectId` is optional on
dump tasks, plan tasks, week-board items, and calendar blocks;
`northStarIds` is optional on projects. Existing data is untouched, and
an untagged task behaves exactly as it always did. Nothing about this
layer is load-bearing until you choose to use it.

### When sync holds off

Your data lives in one file in the cloud, keyed by your secret key, and
every device overwrites that one file. So the app will not send anything
up until it has first managed to *read* what is already there.

In practice you never see this — the read takes a moment and then the
green "Syncing automatically" appears as usual. It matters on a bad
connection. If the read fails, the sync panel says so in amber:

> Couldn't read the cloud copy, so nothing is being sent up. Your edits
> are safe on this device.

That is deliberate, not a failure to recover from. Everything you type
still saves on the device you are using; it just waits before leaving.
The alternative — pushing anyway — is how a phone that couldn't reach
the network for ten seconds could replace a week of work with an empty
file.

Two buttons when it happens:

- **Try again** — retries the read. If it works, syncing resumes and
  whatever you typed in the meantime goes up straight away.
- **Push this device** — a deliberate overwrite: send what is on this
  device up, without having read what's there. Use it when you know this
  device holds the newest copy, typically after working offline. It
  replaces the cloud copy, so don't use it on the device you've been
  using *least*.

If you are ever unsure which device is newest, export before pressing
anything: the safest move is always to get a copy off the device first.
