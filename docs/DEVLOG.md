# Build log

A record of what was built and what was decided. Newest at the bottom. For where each thing lives, see [WHERE-TO-EDIT.md](../WHERE-TO-EDIT.md).

## 2026-11-19, the first night (Claude Code, working alone overnight)

### Decisions made before starting

- **Concept:** a tour of a football stadium inspired by the Santiago Bernabéu. Each part of the ground is a section. Players other than number 8 appear only in Easter eggs.
- **Look:** realistic shapes and bright floodlit colour, not cartoon. Night and day both supported.
- **Phones:** the flat "match view" by default, with the 3D tour one tap away.
- **No official club assets.** White kit, names and numbers only, no crest, no anthem.
- **Résumé:** a public copy with no phone number.
- **Photo captions:** general ("All-Star Media Day"), no names on individual photos.
- **Contact:** email and LinkedIn buttons, no form.
- **Hosting:** a free `vercel.app` address.

### Phase 1: setup

- Next.js 16 app created, GitHub repo `RyanRaiSaini/personal-site` made public, Vercel project created and connected so every push to `main` deploys.
- GitHub Actions runs lint, type-check and build on every push.
- Three.js, React Three Fiber, drei and zustand added.

### Phase 2: content

- All copy written into `app/data/portfolio.ts` from the résumé, the GitHub profile README and Ryan's answers.
- 13 All-Star photos chosen from the 34 supplied, shrunk to WebP with location data stripped. Headshot taken from the GitHub avatar; STARboard portrait from Make-A-Wish Canada's page.
- Section registry written: eleven places, their names, minutes and page titles.
- Checked against the sources: BHive's own description (thebhive.ca), the STARboard page, the Hemophilia Ontario article, the NBA.com video page and the NBA Cares Instagram post.
- **Spelling corrected:** the scholarship is "John Plater" (Hemophilia Ontario's own spelling). The original résumé file says "Platter".

### Phase 3: the stadium

- The bowl is a rounded rectangle; a "sweep" builder (`stadium/path.ts`) makes the tiers, walls, roof and big screen by running a cross-section round it.
- Pitch drawn by a shader, so lines stay sharp at any distance.
- About 35,000 fans drawn in one call (`stadium/Crowd.tsx`), with a card display in the main stand's second tier.
- Roof with ten sliding panels; the big screen is an LED ring under it; LED boards round the pitch; goals, nets, corner flags, dugouts and the tunnel.
- Light follows the real sun over Brampton (`lib/sun.ts`), with floodlights taking over at night or under a closed roof.

### Phase 4: the tour

- Camera rig: an oval track for the overview (drag to turn, scroll to zoom, slow drift), eased flights between sections, a curtain when cutting into a room.
- Each section is its own page with real text. The page shell (`world/WorldShell.tsx`) keeps the 3D world in step with the address.
- Name tags were first drawn with drei's `Html`; it threw errors when unmounting under React 19, so they were replaced with ordinary page links positioned from a per-frame projection (`world3d/Hotspots.tsx` and `world/Tags.tsx`).
- Panels slide the 3D view aside using a camera view offset, so the subject stays centred in the free space.

### Phase 5: rooms

- Dressing room, trophy room, press room, ticket office and mixed zone, each built from boxes and lit signs at its own far-away origin. Only the room being visited exists.
- After testing, locker 66 was moved to the left end of the main row, the press photos to the back wall and the basketball to the desk, because the panel was hiding them on wide screens.

### Phase 6: live data

- `/api/weather` (Open-Meteo, kept ten minutes) and `/api/contributions` (GitHub's public calendar, kept an hour, with a saved fallback copy).
- The roof in "auto" closes at night and in rain or snow; the colour theme follows the roof. A script in the page head sets the theme before first paint.
- Rain and snow fall through the open roof.

### Phase 7: players and Easter eggs

- A jointed player figure with poses for running, shooting and three celebrations.
- Seven eggs: the penalty, the corner-flag goal, the "hala" fireworks (also the classic cheat code), the VAR 404 page, the fifteenth click on the trophy cabinet, the basketball, and locker 66.
- Opening a project replays a goal by number 8.
- Five were set off with real clicks that night: the ball on the penalty spot, locker 66, the basketball, the trophy cabinet and the VAR page. The corner flag and the "hala" fireworks were only started from code; both were set off for real the next morning (see below).

### Phase 8: match view, 404, extras

- `/match`: the whole site on one page, with a match clock that follows the scroll.
- Red-card 404, error page, sitemap, robots rules, number 8 icon, link-preview image.

### Phase 9: sound and polish

- Crowd, roar, thump and whistle synthesised in the browser (`lib/audio.ts`); off until the visitor turns it on.
- The home text no longer swallows clicks meant for the pitch.
- Stars redrawn as points, the trophy room brightened, several camera framings widened.
- A glow pass (bloom) added for the two higher quality levels, so floodlights, the big screen and lit signs shine. Measured at the browser's 30 frames-a-second cap on an Intel Iris Xe laptop.

### Known gaps and things to look at next

- The résumé PDF was checked for length (one page) but not viewed as an image on this machine; open it once and check the layout.
- The notes under two awards ("Leader of Tomorrow…", "John Plater…") are general wording; replace with the exact criteria if wanted.
- The 3D tour on a phone works (lighter crowd, bottom sheet) but has had only a quick look.

## 2026-11-19, the morning after

### The address

- `ryansaini.vercel.app` added to the Vercel project and set as `profile.siteUrl`, so the sitemap and link previews use it. The README and the repo's website link point to it too.
- The first address, `personal-site-olive-tau.vercel.app`, still works.

### Easter eggs, checked again

- **The corner flag:** a real click on the south-east corner flag starts the goal. From the normal overview the flag was a small moving target (about 14 pixels wide from across the stadium, and off the bottom of the screen when the camera is near it), so the test click was made with the camera parked beside it.
- **"hala":** real key presses (h, a, l, a) start the fireworks.
- **Bigger targets:** the invisible click targets on the ball and the corner flag were enlarged (`players/Cast.tsx`), and a click at the end of a drag no longer counts.
- Not tried with real keys: the cheat code (up up down down left right left right B A).

### Seen while testing, not yet changed

- In the corner-flag scorer's close-up, the "GOOOOOOL!" banner sits over his head.
- On the home view, name tags can drift across the name and the opening lines at some camera angles.

## 2026-11-19, the realism redesign

Ryan's verdict on the first build was "cartoony". This pass rebuilt the stadium to look like a real building, cut what it costs to run, and restyled the page's own text. The write-ups are in [redesign/](redesign/): why it looked cartoonish ([FINDINGS](redesign/FINDINGS.md)), the two Sketchfab models ([MODELS](redesign/MODELS.md)), every asset and licence ([ASSETS](redesign/ASSETS.md)), the pictures ([COMPARE](redesign/COMPARE.md)), the interface ([INTERFACE](redesign/INTERFACE.md)) and the measurements ([PERFORMANCE](redesign/PERFORMANCE.md)).

### Before starting

- The old site was photographed from 14 fixed spots (`npm run shots`, pictures in `redesign/before/`) and tagged `checkpoint-before-realism`.
- Both Sketchfab models were downloaded, opened in Blender and measured. Neither became the stadium: one is three million loose points, the other is the old ground with club lettering on it. The scan's outer measurements were used; its author is credited.

### The stadium

- **Built in Blender from Python scripts** (`blender/`): four tiers with real steps (24, 16, 16 and 17 rows), aisles, entrances cut into the upper tiers, tier fronts with glass, a truss roof with ten sliding panels, a ring of screens and a ring of floodlights. 63,322 seats, each placed.
- **Packed to 1.7 MB** (`scripts/pack-stadium.mjs`). The seats are drawn as 152 blocks of copies, with a detailed seat near the camera and a plain one far away.
- **Light worked out in Blender.** Every corner of the model, every seat and every half-metre of the ground carries how much sky it sees, how much sunlit pitch, and whether the sun reaches it. The site reads those numbers (`stadium/bakedLight.ts`), so the roof's shadow and the gloom under the tiers cost nothing while the page runs.
- **One daylight.** A photographed sky from Poly Haven lights the bowl and shows through the roof. The clock in Brampton now decides only day or night.
- **Photographed surfaces** on concrete, painted walls, the roof deck and the pitch, at life size.
- **The pitch** has mowing stripes that change with the viewing angle, wear, and blade detail.
- **No sponsors anywhere.** The boards round the pitch are blank and the ring of screens is dark except during a goal or the fireworks. The scrolling text is gone.
- **Night** is a ring of lamps under the roof, a bright pitch and lit blue stands.
- **Pitch side:** the dugouts are rows of high-backed bench seats under a ribbed canopy; the boards open in front of them; the tunnel is dim.
- **Cameras:** the overview rides a track along the third tier; About, Projects, Experience and GitHub use long lenses from further back.

### Two bugs found on the way

- The packing step was throwing away the model's texture positions, so the photographed surfaces showed as one flat colour. Found while asking why the floodlights would not light up. Fixed in the packer.
- The floodlight glass had been modelled facing the stands, not the pitch.

### What it costs to run

- **It no longer draws when nothing is happening** (`world3d/FrameGovernor.tsx`): full rate while something moves or the visitor is active, 30 a second for a while after, then nothing until the next input, and never while the tab is hidden.
- **The biggest single cost was not 3D at all:** the ten floating name tags. Their pulsing pins made the browser restyle the page on every frame, and moving ten of them cost about 6 ms a frame. They now move in whole pixels, only when a frame is drawn, and the pins are still.
- Fourteen see-through materials were being re-checked twice a frame by three.js (`forceSinglePass` fixes it).
- Frosted glass is gone from the interface: blurring a moving 3D picture behind every panel is work for the graphics chip on every frame.
- Quality levels were set from measurements on this laptop's built-in graphics, not guesses. The glow pass is "high" only.
- A simpler material for the seats was tried and thrown away: the saving was inside the noise and the seats looked like toys.

### The interface

- One type family (Barlow) in two widths, solid plates, a name caption in the corner of the home screen, and Projects, Experience, Résumé and Contact in the top bar.
- Name tags are one short line and keep clear of the page's text and of each other.
- A loading bar with a percentage; after 12 seconds an offer of the flat view; if the 3D breaks, the flat view opens.
- "Number 8" is on the shirt and nowhere else.

### Not done in this pass

- The player figure and the five rooms are still the earlier code-drawn versions.
- The stadium is empty. A believable crowd is a job of its own.
- The outside of the stadium is not modelled, because no camera goes there.
- Ryan's content decisions from the same day (dropping Skills and Now, folding GitHub into Projects, the formal rewrite, the start screen in the tunnel, the résumé from his LaTeX original, moving number 66's egg) are waiting for his go.
- In the corner-flag scorer's close-up, the "GOOOOOOL!" banner still sits over his head.

## 2026-11-19 and 20, the content pass and the new players

Ryan's go covered: a quieter sound, a second quote, tabs for the long sections, formal wording, his earlier content decisions except removing sections, and realistic players from Mixamo.

### Words and layout

- Every section is written in a formal register, and built from one set of parts with one set of gaps (`.sec`, `.part`, `--gap-block`, `--gap-item`). The long sections are split with tabs (`Tabs.tsx`): Projects, Skills, Awards and In the News.
- Skills, Now and GitHub stay as sections (Ryan reversed the earlier decision to drop them).
- The quote under the photo album is a second, different one from the same published article.
- The sound is about ten decibels quieter and no longer one steady hum: a low murmur with far-off swells, claps and a drum at random.

### The players

- The code-drawn figures are gone. Every player is a copy of one model, rebuilt in Blender from Mixamo's "Remy" (body and skeleton only) and moved by Mixamo motion capture: `blender/build_players.py`, section 11 of WHERE-TO-EDIT.md.
- What the build does to the base: an athlete's build; the thighs the base model comes without; shorts shortened and cleared of pockets; long socks cut level under the knee; the shirt's picture made white with a gold collar and cuffs; hair and eyebrows near black, eyes brown, one skin colour all over so a single tint suits it; short curls and three beards as separate pieces; four standing poses worked out from where the hands and feet should be.
- Each player is told apart by `kits.ts`: skin tone, hair, beard, height and number. No face is taken from a photograph.
- The clips had their travel over the ground taken out and written down, with the moment and place of each kick, so the site can stand a player where his boot will meet the ball.
- The goals are re-timed to speeds a person can run. The two guest goals are scored past a goalkeeper. Number 66's Easter egg moved from a locker to a shirt on the bench, and he now comes on to hit the pass himself.
- Mixamo's own files are not in the repo.

### Numbers, not names (2026-11-20)

- Ryan's decision: only number 8 has a name on his shirt (SAINI). Every other player is a number and nothing more (6, 10, 66 and the goalkeeper's 1): on the shirt, in the goal banner, on the ring of screens, in the code and in these notes. The Interests line on the About page was reworded to match.
- Number 8 is drawn to Ryan's own description: 1.85 m, brown skin, a full goatee joined to the moustache, an athletic build (`KITS.saini` in `players/kits.ts`).
- The build changed for it: broader shoulders, a deeper chest, a narrower waist, fuller arms, calves and thighs (`SHAPE` and `THIGH` in `blender/players/params.py`). The base model's red blotches are evened out and its pores smoothed, so a brown tint comes out clean, not rusty (`SKIN_EVEN`, `SKIN_SMOOTH`). The goatee is one oval round the mouth with the lips left bare (`_circle` in `blender/players/head.py`).
- The goalkeeper's number is printed in white: navy was lost on his green shirt. His dive was recorded one way only, so in one of the two goals he is shown as in a mirror, and his number came out back to front; a mirrored player's shirt is now printed the other way round (`Player.tsx`, `keeperMirrored` in `Cast.tsx`).
- Looked at and left alone: the fingers in the hands-on-hips pose. The breathing clip already curls them about as much as a hand resting on a hip would.
- The arms-wide celebration is the exception. At the end of an outstretched arm the same half-curled fingers read as limp, so that pose now holds the hands open (`arms_wide` in `blender/players/stances.py`). The model file did not change: only the list of bones the pose fixes, in `player.json`.

### The shorts on a raised leg (2026-11-20)

- With his foot on the ball, number 8's raised leg looked like a thin stick inside a white bell. The cause was in the base model. It has no legs, so each leg of its shorts is closed off inside by a level sheet a little above the hem. The thigh built for it stood through that sheet, and from in front the sheet showed as a white ceiling round the leg.
- The same sheet had been taken for the crotch, so the cloth was only ever fitted to the thigh in its last two centimetres. To stop the thigh showing through higher up, its hidden part had been drawn in thin: the stick.
- `fit_shorts` (`blender/players/kit.py`) now takes the sheet out, finds the real crotch (0.795 m up, not 0.689) and hangs the cloth 14 mm clear of the thigh's own outline all the way up. The thigh stays full under the cloth and sits forward of the shin's line, where a thigh's bulk is (`THIGH` in `params.py`). The hem hangs straight and level.
- `blender/check_players.py` proves it: it plays the ten clips and four poses and measures 360 places on the thighs against the cloth. Nothing shows through, and the cloth comes no nearer than 12 mm. Run on the model from before, the same check fails.
- The inside of the shirt's hem was gold (its turned-in edge shares the collar's part of the picture) and showed as a fleck at the hip. It is white now.

### The goalkeeper in number 8's goal (2026-11-20)

- Number 1 had been built for the two hidden goals only, so the goal visitors see most, number 8's replay when a project is opened, went into an empty net. Ryan pointed this out. He is now in goal for it too, and dives the right way a moment too late (`keeper: "late"` in `GOALS.saini`, `players/shows.ts`). At first he came on only while the replay played, so the Projects view still showed an empty net; he now waits on his line the whole time Projects is open (`Cast.tsx`).

### Four rooms made cleaner (2026-11-22)

- **GitHub:** the picture in the seats is gone. With only a few active days it was a handful of white seats that showed as torn chunks in the rows. An LED scoreboard now hangs under the main stand's second tier (`stadium/GithubBoard.tsx`), and the panel shows the last 16 weeks instead of a mostly empty year.
- **Trophy room:** the four cases stand closer, so all show beside the panel; matt glass and softer lamps take away the glare; larger plaques; a plain stone floor; a navy runner, velvet ropes and a warm-lit cabinet.
- **Ticket office:** the programme's frame no longer covers the TICKETS sign and its glare is gone; a matchday board and two pendant lamps fill the dark ceiling.
- **Dressing room:** boots under every locker, the match ball on the edge of the crest in a pool of light, a bag of training balls in the corner; the plank bench that hid the crest is gone and the ceiling ring is dimmed.
- **Mixed zone:** four broadcasters' microphones (plain coloured cubes, no names) clamped to the barrier, and a TV camera on the player; the pole microphones and the glaring ceiling strips are gone.
- **Press room:** a lighting rig over the stage, a softbox, two broadcast cameras with red lights, a centre aisle, a navy carpet and PRESS on the chair backs; the ceiling panels are dimmed so the light falls on the desk.

### Overnight polish (2026-11-22 to 23)

- **The ticket office** (Ryan: "hideous"). The lit booths behind the windows sat behind the back wall, so the windows were grey; they glow now, with a clerk inside. Club-blue walls with a navy band, ceiling panels of light, carpeted queues with gold GATE A markings, a club banner, a framed player profile with my photo, and a scarf wall. Number 8 stands in the queue.
- **The trophy room** is the HALL OF HONOURS, with SALA DE TROFEOS beneath.
- **The flat view's name** is centred and much larger.
- **The near crowd** reads as different people: rounded figures, five hair colours, beanies, club scarves, each fan turned his own way.
- **The players' beards** have a fine hair grain instead of a flat black shape; eyes a touch softer.
- **The panels and the home card** are match-broadcast graphics: deep royal in either theme, a header bar with a slanted title and a gold sash, angled corners, tinted blocks and slanted tabs instead of grey-outlined boxes.
- **Fixed:** Projects opened with the first project already open, so opening it did not play the goal; the boxed tags are gone (lists read as one line of text, and Experience drops its tag rows).

### A full ground (2026-11-22)

- About 54,000 fans now sit in 86% of the seats (`stadium/Crowd.tsx`). Each is a flat cut-out facing the pitch, all drawn in one step: four poses (arms down, an arm up, arms folded, clapping), seven shirt colours led by the home white, a range of skin tones, a little variation in size. They take the same worked-out light as the seats, so they sit in the roof's shade by day and under the floodlights at night.
- Seen from far off, the blue of the seats showed round every fan and the stands still looked empty, so a taken seat is now darkened to the colour of legs and coats (`TAKEN` in `Seats.tsx`); which seats are taken is shared in `stadium/crowdPlan.ts`.
- When a goal goes in, the crowd jumps for a few seconds, each fan in his own time.
- Close to the stands the cut-outs looked flat, so any block of seats within 30 metres of the camera and in view now has fans in the round instead (`stadium/fanFigure.ts`): a seated figure of about 170 triangles with head, hair, arms and legs, his own shirt and skin, and one in eight with an arm raised. Blocks behind or beside the camera keep their cut-outs. The closest view of the stands draws about 2,700 of them, some 460,000 triangles, and still runs at 60 pictures a second. At first the overview camera, which sits above the east stand, put figures in the blocks just below it, seen only from behind; a block now swaps only when the camera is on the pitch side, facing the fans.
- A second pass made them less like copies of one figure: rounded bodies and heads, hair in five colours, a beanie on one in five and a club scarf on about a third, and each fan turned a little in his seat with his head turned his own way (`aLook` in `Crowd.tsx`, read by `fanFigure.ts`).
- Found on the way: the random numbers behind each seat were related to one another, so whether a seat was taken decided part of the fan's pose and shirt. No taken seat could ever get the raised-arm pose, and the shirts were not in their intended shares. They are now properly mixed (`seatHash` in `crowdPlan.ts`).
- Cost, on the overview by day (1280 x 720, development server): about 40 pictures a second against 48 before; About is unchanged at 60; nothing at rest. The "low" quality level goes without the crowd.

### Floodlight beams at night (2026-11-22)

- At night, shafts of light now fall from the ring of lamps under the roof, brightest at the lamps and fading toward the pitch, with a halo along the lamp bar (`stadium/FloodBeams.tsx`). It is one see-through surface swept round the bowl and painted in its shader, so it never hides anything. By day it fades away.
- Cost, measured on the overview at night (1280 x 720, development server): about 43 pictures a second with the beams against about 50 without, and nothing at rest. The "low" quality level goes without them.

### The start of a visit

- A first visit opens in the players' tunnel: my name, "Start the tour", and the pitch lit at the far end. Pressing it plays the walk-out and opens About. The top bar is there throughout, and visitors who prefer less motion never see it.
- The tunnel is lit from its mouth: dark at the back, brighter toward the pitch.

### The résumé

- The PDF is set to match the LaTeX original: Computer Modern, the same margins, sizes and spacing, so its lines turn where the original's do. Two differences only: the email address where the phone number was, and "Plater" spelt correctly.

### Found on the way

- The lettering on the ring of screens was upside down (a model counts a picture's rows from the top, a painted canvas from the bottom).
- The goal banner sat over the scorer's face in his close-up; it is now in the lower third.
- The shirt on the bench could be clicked from the start screen, through the tunnel wall.

### Not done

- ~~The stadium is still empty: no crowd.~~ Done on 2026-11-22: see "A full ground" below.
- The players share one face. Hair, beard, skin tone, height and build do the work of telling them apart.
- The on-page résumé (the web version of the sheet) is still set in Times, not Computer Modern.

## 2026-11-23, the realism night

### A crowd of real people

- The fans are no longer painted cut-outs. Two of Mixamo's stock characters are sat down by motion capture and rendered in Blender in four poses each (hands on knees, an arm up, both arms up, both arms high): `blender/build_crowd.py`, `npm run crowd:build`, then `npm run crowd:pack`.
- A second picture marks each person's shirt, skin, trousers and hair, so every fan gets his own shirt colour, skin tone, trousers and hair colour. Half are drawn as in a mirror, so the two men make many more faces.
- The fans in the round near the camera (`fanFigure.ts`) are gone: the rendered people look better up close than they did, and cost less.
- Each fan's card is cut to the outline of the person on it (`boxes` in `crowd.json`). Only about a quarter of each cell is person, and the empty part costs as much to draw.
- Cost, overview, 1280 x 720, development server, on mains: about 52 pictures a second with the crowd against 59 without it.

### A broadcast picture

- The picture is now finished as a television match picture is graded (`atmosphere/grade.ts`): the same ACES curve as before, then a little more contrast, richer colour, shadows a touch cool and highlights a touch warm. It costs nothing: it fills in three.js's "custom" tone mapping, the renderer's own last step, and at "high" it replaces the tone-mapping step of the glow pass.
- The mowing stripes were scaled by how far the camera looked along the pitch, so from the stands (looking across it) they all but vanished. They now keep most of their strength from every side, and are stronger (`STRIPE` 0.15). The grass is a deeper, cleaner green.
- The floodlight beams at night are fainter (`STRENGTH` 0.22): they had been washing out the stands.

### Smoother camera, and goals shot like television

- Every camera move now runs through a soft spring (`FOLLOW`, 0.16 s): the camera follows its plan as a camera on a crane does, so a flight cut short, a change of section mid-flight, or a show handing back control never jerks. Shows that want a hard cut still get one (`rig.snapOverride`).
- Flights turn the view along the arc between the first and last directions instead of sliding the look-at point in a straight line, which had swung the view round when the two pointed different ways. The easing is gentler at both ends (no jolt in speed or acceleration).
- **Fixed:** flights between the pitch and somewhere high went through the stands (after a guest goal, the camera flew back to the overview through the seats). Such flights now climb above the lower end first and travel at height.
- The guest goals are directed like a match broadcast: the strike on the main camera high in the main stand, panning with the taker and then the ball on a long lens; a cut to a hand-held camera at the scorer's shoulder as he wheels away; then the slow turn round him.
- Speed readings tonight were lower across the board because OneDrive was syncing hard in the background. With the crowd shown and hidden in turn, its cost was unchanged at about 8 pictures a second.

### The players: cloth, skin, and getting about

- The kit, skin, hair and boots use three.js's physical material: the kit has a soft sheen where the cloth turns from the light, the skin a warm glow round its edges (standing in for light scattered under it), the hair a sheen, and the boots a lacquered shine (`FABRIC` and the materials in `players/Player.tsx`).
- Number 8 no longer jumps between spots. A long way off, he is put a few metres short of his mark and runs in, slowing as he arrives, while the camera comes in; a short way, he jogs or turns on the spot. Changing from one way of standing to another is a fade, and after his own replay he jogs back from where he celebrated, out of the celebration's last pose rather than snapped out of it (`RUN_IN`, `BRAKE`, `RESTANCE` in `players/Cast.tsx`).

## 2026-11-23, Ryan's notes, the same night

- **The font** is now Saira (headings in Saira Condensed): a geometric sports face, closer to match graphics than Barlow was (`app/fonts.ts`). The panel headers, section titles, highlighted numbers and the coursework line are centred, like a presentation slide.
- **Fixed: the crowd disappeared during a goal.** When the picture runs slow for a few seconds the site steps down a quality level by itself, and "low" hid the crowd for the rest of the visit. A goal's camera work is the busiest moment, so that is when it happened. At "low" the crowd is now thinned to 40%, spread evenly (`LOW_SHARE` in `stadium/Crowd.tsx`), never hidden.
- **The last section leads out:** "next" from Contact goes to the whole stadium, not round to About (`panelText` in the data file).
- **No more Spanish** on the signs, ring screens or Easter eggs.
- **GitHub** shows the last 4 weeks, as a calendar with each day's count in its square, in the panel and on the scoreboard.
- **The ticket office** has the résumé itself in the frame between the windows (a picture of its first page, `npm run resume:image`), a board of four numbers from the résumé where the banner was, "Ticket office" over the windows, and "Open" signs in the windows instead of the two shapes that stood for clerks.
- Found on the way: a material that is given its picture only after it first draws keeps the shader it was built without, so the résumé frame showed blank. It is keyed now, so a new material is made when the picture arrives.
- **Someone at each ticket window:** a clerk in a navy staff polo sits behind each counter, one of the crowd's rendered people recoloured (`rooms/clerk.ts`).
- **The trophy plaques are readable:** each award has a short plaque name in the data file (`plaque`), set large on a plaque that fills the pedestal's front, with its value or giver beneath.
- **Make-A-Wish and the NBA** now opens with STARboard (a large portrait card and a link to the board), then the three numbers, three photos from All-Star weekend, the quote, and the story in full at the bottom.
- **Real materials in the rooms.** Nine more Poly Haven surfaces (CC0): walnut, white leather, marble, rubber tiles, polished concrete, laminate, plaster, a carpet weave and metal plate (`npm run stadium:assets`; about 540 KB on the site). `rooms/surfaces.ts` makes a material from any of them. Every room's walls and ceiling are now real plaster in the room's colour; the dressing room has rubber tiles, the trophy room marble, the ticket office polished concrete, the press room laminate.
- **The dressing room, rebuilt as a top club's:** white walls and ceiling, walnut lockers with quilted white leather backs and padded seats, a lit plate with number and name over every locker, a folded towel and a bottle at each seat, boots in a different colour for every player, a tactics board showing the eleven in their 4-3-3, and a white carpet with navy and gold rings.
- **Reporters in the press room:** eight of the twelve seats are taken, one with his hand up, and two more cameras stand at the side and the back. The crowd's two people were rendered again from behind for them (`npm run crowd:build:back`).
- **Contact is out on the pitch:** a flash-interview backdrop on the grass between the tunnel and the home dugout, with three microphones on stands, a camera and a light, and boards with my email and LinkedIn either side. Number 8 stands in front of it, facing the camera, with the crowd behind. The dark mixed-zone room is gone (`stadium/FlashZone.tsx`; `FLASH` in `dims.ts`).
- **Logos:** the Make-A-Wish and NBA logos head the "Make-A-Wish and the NBA" tab, on a white strip (`public/logos/`, sources in `docs/redesign/ASSETS.md`).
- **The bowl, up close:** the pitch takes the grain of the photographed lawn near the camera, fading out in the distance (its colour still comes from the shader), and the dugout seats are padded leather.

## 2026-11-24, more realism

- **The glass on the front walls no longer reads as a grey band.** It was a pale tint lit by the sky, which washed out the first rows; it is now a faint dark tint with the sky's reflection, nearly invisible head-on, as stadium glass is (`Glass` in `stadium/materials.ts`).
- **The boards round the pitch are switched-on LED screens** showing plain club blue, darker at the foot, with the grid of lamps visible up close. Still no words and no sponsors (`LED` in `stadium/AdBoards.tsx`).
- **The crowd is never quite still:** each fan shifts slowly from side to side and settles, at his own pace (`stadium/Crowd.tsx`). It moves only while the picture is drawn, so the page still rests.
- **The tunnel** has rubber tiles underfoot and wear in the wall paint (Poly Haven photos laid over its painted light).
- **Photographers behind each goal line:** eight a side on low stools, in hi-vis bibs, long lenses on the pitch, as at every televised match (`stadium/Photographers.tsx`).
- **Stewards along both touchlines,** on chairs on a step at the foot of the stand, facing the crowd in hi-vis vests (seen from behind; `stadium/Stewards.tsx`).

### A camera's lens (after Ryan's reference pictures and FC 27's screenshots)

- **Shallow focus:** at "high", a depth-of-field pass (in the glow pass that already exists, at half size) keeps the camera's subject sharp while the stands melt away and lights turn to soft discs. Wide shots stay sharp throughout, as on television; the closer the subject, the stronger the blur (`atmosphere/Effects.tsx`). At "low" and "medium", where there is no such pass, the crowd itself softens with distance from the focus, at no extra cost (`vBlur` in `stadium/Crowd.tsx`).
- **Film grain** over the picture, a still noise pattern in the page's stylesheet, so no flat colour ever looks flat (`.world-vignette::after` in `app/globals.css`).
- **Stewards** sit only on the far touchline now, raised higher: from pitch level on the main stand's side all that showed of them was a head over the boards.
- **Flags in the crowd:** about one fan in two hundred holds up a flag on a pole, waving: plain club colours with a stripe, no crests or words (`stadium/CrowdFlags.tsx`; `SHARE`, `COLOURS`).
- **The LED ribbons along the tier fronts are lit:** club blues with slow bands and two sweeps of light chasing round the bowl, and the lamp grid up close. No words or sponsors (`ribbonMaterial` and `RIBBON` in `stadium/materials.ts`).
- **The grass** carries the lawn photo's larger texture across the middle distance as well as close by, and has a little sheen, as grass catching the sky at a low angle does (`stadium/Pitch.tsx`).

### Night glare, goal smoke, and finishing touches

- **Floodlight glare:** a soft halo round every lamp in the ring under the roof, at every quality level, blazing at night and nearly gone by day (`stadium/FloodGlare.tsx`; `GLARE`).
- **Smoke when a goal goes in:** blue and white plumes billow up from four places in the lower stands and drift off on the wind over about 13 seconds (`stadium/GoalSmoke.tsx`; `SOURCES`, `LAST`, `WIND`).
- **The flags** take the same worked-out light as the seats they are held over, so they sit in the roof's shade instead of glowing, and are smaller.
- **The grass grain** reaches further from the camera and is stronger in the middle distance.

### Fixed: blue flicker in the stands (2026-11-24, reported by Ryan)

- On loading, the stands flashed blue. Three things moved by less than a pixel at a distance and shimmered: the tier ribbons' fine moving stripes and lamp grid, the crowd's sway (a fan far off is a few pixels wide, so moving him flips those pixels between him and the blue seat behind), and the out-of-focus softening, which also softened each fan's outline so that fans vanished and reappeared over their seats as the focus changed during the walk-out.
- Now the ribbons are a steady glow with one broad, slow swell; only fans within about 30 m of the camera sway; and the softening never touches a fan's outline. Measured on the overview, sharp pixel changes in the stands between frames fell from 0.35% to 0.09% (what is left is the flags waving).
- The haze in the bowl is also stronger, so the far stands sit back as in a broadcast, and at night it glows faintly instead of darkening.
- **A modern match ball** (white, curved panel seams, bold printed strokes in navy, royal and gold, no maker's mark; `ballTexture` in `players/Cast.tsx`) and **corner flags whose cloth ripples** (`stadium/PitchSide.tsx`).
- **The trophy room is panelled in walnut** (a room's shell can now take a real wall surface: `wallSurface` on `Shell` in `rooms/common.tsx`), and **the press room's and ticket office's carpets are a real weave** in navy.
- **Television cameras along the far touchline,** on tripods behind the boards with their operators (`stadium/PitchCameras.tsx`; `ALONG`).
- **Distant flags** keep only a slow sway; their fast ripple is for flags near the camera (it shimmered from across the bowl). Sharp pixel flips in the stands are now about 0.03% by day and 0.06% at night.

### Fixed properly: the blue shimmer in the stands (2026-11-24, Ryan's second report)

- The first fix was measured with the camera parked, but the home view drifts, and that is when the stands shimmered. Measured again with the camera nudged a few centimetres between frames: the crowd caused nearly all of it (with the crowd hidden, sharp pixel changes in the stands fell from 8.4% to 0.4%). Far off, a fan is a cut-out a pixel or two wide that covers one pixel or two as the camera moves, so fans flicked on and off against the dark rows and the bright blue empty seats.
- Now, far from the camera, each fan is drawn as a solid patch of his own averaged colours (a little lighter or darker than the next) instead of a cut-out, eased toward the stands' overall tone as a lens and the haze would. Near fans keep their full figure; the change is gradual with distance (`solid`, `vFar` in `stadium/Crowd.tsx`).
- The ground is fuller (95% of seats taken, `OCCUPANCY` in `stadium/crowdPlan.ts`), and empty seats are a deeper blue (`stadium/Seats.tsx`).
- Result, with the camera moved 8 cm: sharp changes in the stands down from 6.1% to 1.9%, and changes to or from blue from 0.69% to 0.05%. With 20 cm, blue changes from 2.9% to 0.13%.
- **Number 8 in the ticket office** no longer stands in the queue barrier: he is on the open floor in front of the framed résumé (`players/RoomSaini.tsx`).

### Night shadows and colour in the ends

- **Four floodlight shadows under every player at night,** long and thin, pointing to the ground's four corners whichever way he faces; by day only a faint shade at his feet, as the sun throws his real shadow (`shadowTexture` and the `shade` group in `players/Player.tsx`).
- **The ends behind the goals are blocks of club colour:** nearly everyone there in white or royal blue, the sides more mixed (`END_SHIRTS`, `END_FROM` in `stadium/Crowd.tsx`). The distant crowd is evened out less, so the shirts' colour shows; checked with the camera moving, flicker to or from blue stays at 0.05% of the stands.

### No more blue lines; Canada and USA flags

- **The tier-front ribbons are dark again.** Lit, they ran round the whole stadium as bright blue lines, which Ryan did not want; the ribbon shader is gone (`stadium/materials.ts`). The pitch boards stay lit, as he chose.
- **Canada's and the United States' flags in the crowd,** alongside two plain club flags: about 38% Canada, 24% USA, the rest club. Every flag streams the same way, downwind, drooping in the lulls and standing out in the gusts (`KINDS`, `WIND` in `stadium/CrowdFlags.tsx`). Near the camera the cloth ripples; far off it only sways, so nothing shimmers.
- Checked with the camera moving across all the stands: flicker to or from blue 0.00% (8 cm) and 0.05% (20 cm).

### No more blue blocks in the stands (2026-11-24, Ryan's third report)

- The blue blocks and lines in the stands were the seats themselves: bright royal-blue plastic that showed as hard blue rectangles wherever a seat was not hidden by a fan (an empty seat, the front row, the seat backs between fans), and from afar as blue lines along every tier's front rows. Found by painting each material red in turn. The seats are now a dark charcoal-navy, so where one shows it reads as shadow between people (`SEAT_COLOR` in `stadium/materials.ts`).

### Fans queuing at the ticket windows (2026-11-24, Ryan asked)

- **Nine fans in the ticket office's queues,** standing in their own clothes, in single file down the middle of each lane, evenly spaced and facing the window (`FANS`, `STEP`, `LANES` in `rooms/Queue.tsx`). They are the crowd's two Mixamo men, rendered standing from four sides by `build_crowd.py --stand` (`npm run crowd:build:queue`, then `npm run crowd:pack`) into `public/stadium/crowd/queue-*`, recoloured like the clerks (`rooms/clerk.ts`), each with a soft shadow at his feet.
- Two new pictures in the fixed set, `ticket-office` and `ticket-queue` (`scripts/shots.mjs`).

### National flags in the crowd instead of plain ones (2026-11-24, Ryan asked)

- **The plain club flags are gone.** In their place, the big footballing nations: Spain, Portugal, Argentina, Uruguay, Brazil, France, England, Germany, Italy and the Netherlands, alongside Canada (still the most common) and the USA (`KINDS` in `stadium/CrowdFlags.tsx`). Emblems are simplified (a small shield for Spain and Portugal, a plain sun for Argentina and Uruguay), as they read from the stands. National flags only: a club's flag would carry its crest.
- A few more flags overall (`SHARE` 0.45% to 0.6% of the taken seats). Distant flags still only sway, so nothing shimmers.

### Women in the ticket queues (2026-11-24, Ryan asked)

- **Two women, Mixamo's Kate (shirt and trousers) and Megan (T-shirt and jeans),** downloaded with Ryan's Adobe account into `stadium-work/mixamo/raw/` (not in the repo) and rendered standing alongside the two men (`WOMEN` in `blender/build_crowd.py`, a little shorter than the men). The queue sheet now has sixteen cells.
- Each queue now alternates men and women: four women among the nine (`FANS` in `rooms/Queue.tsx`).
- People's trousers can now be coloured too, so the jeans are blue (`trousers` in `rooms/clerk.ts`).
- Megan's download names her bones `mixamorig2:`; the builder renames them to match the clips.

### Women in the crowd, and among the staff (2026-11-24, Ryan asked)

- **Women in the stands:** Kate and Megan are rendered seated, from the front and from behind, in the same four poses as the men, so each crowd sheet now has sixteen cells (`build_crowd.py`). About 40% of the fans are women (`WOMEN` in `stadium/Crowd.tsx`).
- **And among the people around the ground:** the left ticket clerk, three of the eight reporters (`REPORTERS` in `rooms/PressRoom.tsx`), some photographers, stewards and one camera operator.
- **More life in the ticket office:** a fan browsing the club shop scarves, a steward in a high-visibility vest by the barriers, and a programme seller by the rack (`OTHERS` in `rooms/Queue.tsx`).
- Checked with the camera moving across the stands: flicker to or from blue 0.01% (8 cm) and 0.04% (20 cm), the same as before.
- Two phone pictures added to the fixed set, `phone-resume` and `phone-contact` (`scripts/shots.mjs`); the tour, résumé, contact and flat views all fit at phone width.

### No more grey caps of hair in the crowd (2026-11-24, Ryan asked)

- Close up, many fans' dark hair showed as a flat grey cap. Painting the hair red showed every head of hair was found correctly; the grey was the sky's reflection, a faint sheen on each flat picture that is brighter than dark hair. The hair no longer takes it (`stadium/Crowd.tsx`, after `aomap_fragment`).
- One man's hair had a gap showing his scalp, a pale spot on his fringe. When the pictures are packed, any small patch of skin with hair all round it is now marked as hair (`closeHairGaps` in `scripts/pack-crowd.mjs`).
- Flicker on the stands unchanged: 0.01% to or from blue at 8 cm, 0.04% at 20 cm.

### More faces, people in every room, and the speed back (2026-11-24)

- **Seven people instead of four:** Mixamo's Suzie and Sophie (women) and Leonard (a man) join the crowd, the queues and the rooms, downloaded with Ryan signed in to Mixamo. Sophie's jumper and shorts are one mesh; the builder cuts it at the waist (`split` in `build_crowd.py`). James was tried and dropped: he is one single mesh, so his shirt, skin and hair cannot be told apart.
- **The picture sheets are in rows** (sixteen cells to a row for the crowd, twelve for the standing people), so none is wider than 4096 pixels, which some phones cannot load (`COLUMNS` in `build_crowd.py`, `stadium/Crowd.tsx` and `rooms/clerk.ts`).
- **Each person's own skin tone is measured** when the pictures are packed (`tones` in `scripts/pack-crowd.mjs`), and the crowd darkens each from there, since a picture can only be darkened.
- **People in the dressing room** (the kit man at the lockers, a coach at the tactics board) and **the trophy room** (two visitors at the ends of the row of cases) (`STAFF`, `VISITORS`); the programme rack and its seller now stand in the club shop, in view. `People` in `rooms/Queue.tsx` draws standing people in any room.
- **Speed:** a side-by-side measurement found the extra flags added on the same day cost about six pictures a second on the overview; the flags are back to their earlier number (`SHARE` 0.45% in `stadium/CrowdFlags.tsx`), every country kept. The women and the new faces cost nothing measurable. Production build, on mains power: overview 37 to 40 a second, About 60.
- Checked at night and mid-goal (new pictures `night-crowd`, `goal-crowd`, `dressing-room`, `trophy-room` in `scripts/shots.mjs`). Flicker on the stands unchanged: 0.01% to or from blue at 8 cm, 0.04% at 20 cm.

### Lighter on phones, people at pitch side, easier rebuilds (2026-11-24)

- **Phones:** the crowd's sheets had grown to about 37 MB of graphics memory, and the rooms could hold about 100 MB of decoded pictures. Every sheet now also comes at half size (`*-small.webp`, written by `scripts/pack-crowd.mjs`), used on the "low" setting, which phones get: a quarter of the memory, and 80 to 220 KB to download each (`stadium/Crowd.tsx`, `rooms/clerk.ts`). New pictures `low-crowd` and `low-ticket-office` keep the low setting (`keepQuality` in `scripts/shots.mjs`).
- **Grey hair in the rooms:** checked; the people in the rooms are not lit by the open sky, and their hair already reads dark. Nothing to change.
- **Rebuilding:** `npm run stadium:build`, `players:build`, `players:check` and the `crowd:build` scripts now go through `scripts/blender.mjs`, which finds Blender (on the path or under Program Files) and the folder of downloads kept out of the repo (`$STADIUM_WORK`, `../stadium-work` or `~/stadium-work`). Before, they pointed at a folder that does not exist on this laptop.
- **The ticket-office steward** now stands by the right-hand window, clear of both queues from every angle (`OTHERS` in `rooms/Queue.tsx`).
- **Pitch side:** coaching staff on both benches (three a side, in tracksuits; the shirt Easter egg on the south bench left clear), the fourth official in black between the dugouts, just off the tunnel mouth, and eight ball kids on stools along the touchlines, clear of the cameras, the flash interview and the photographers (`stadium/MatchStaff.tsx`). No other players: they belong to the Easter eggs.
- **Flicker readings:** the moving-camera test must hold the quality level; the site lowers its own quality after a slow first second, and a thinner crowd reads differently. Held at medium, this version and the live one before it read the same: 0.02% of the stands to or from blue at 8 cm, 0.07% at 20 cm (the earlier 0.01% and 0.04% were taken after the site had lowered itself).

### Faster on phones, and an accessibility pass (2026-11-24)

Lighthouse (Google's audit, run with `npx lighthouse@13.6.0`, not added to the project) on the live site, phone profile: performance 40, accessibility 97, search 92; my name was painted 5.9 s in.

- **Phones go straight to the flat page.** The phone page is /match, but the switch happened only after the whole 3D page's code had loaded and run. The script in `app/layout.tsx` that runs before the first paint now sends phones (and anyone who chose the flat view) asking for the home page straight to /match. After: name painted at 1.7 s, performance 69, accessibility 100, search 100 (it also removes the clash of two "canonical" addresses, / and /match, on one page).
- **The GitHub calendar's numbers are readable** on every square: each green has its own text colour, per theme (`--level-ink-N` in `app/globals.css`, used in `sections/GithubContent.tsx`). Some were 1.1 : 1 against their square.
- **The name button's spoken label** now includes what it shows: "Ryan Saini (RS), home" (`ui/SiteHeader.tsx`).
- **Keyboard:** checked by driving the site with Tab and Esc. A skip link comes first; the top bar, the floating name tags (each shows a gold ring when focused), then the home card follow in order; an opened section moves focus to its title; Esc goes back to the stadium. Reduced motion is respected (no start screen, camera cuts instead of flights, players still).
- Left as is: Lighthouse's desktop "blocking time" is the 3D stadium running without a graphics chip in its headless browser, which no visitor's laptop does; the name is painted at 0.5 s there. The redirect to /match costs a phone one extra request, far less than the wait it replaces.

### Smoother on slow laptops, and each project scored in its own corner (2026-11-24)

Ryan found the stadium choppy on his laptop. Timing a frame on this laptop (Intel Iris Xe) showed where the time goes: a frame took 25 to 30 ms at full size and about 16 ms at three quarters of it, and the crowd's share was 4 to 8 ms. The graphics chip filling pixels is what holds it back.

- **Dynamic resolution, as games do** (`FrameGovernor.tsx`, `RESOLUTION`): the time each picture takes to draw is measured, and when it is too long for a smooth frame rate the picture is drawn a little smaller, in steps down to 70% of full size, going back up when there is time to spare. On this laptop, with the pointer moving: about 27 pictures a second before, about 40 after. Timing the drawing rather than counting frames leaves alone laptops that cap the browser at 30 to save battery. Fast machines never change. The labels and panels are page text, so they stay sharp. An address that sets the quality (`?quality=`) holds the picture size, so the test pictures and measurements stay comparable.
- **Things that never move are no longer recomputed every frame** (`Frozen.tsx`): the boards, the Contact backdrop, the photographers, stewards, TV cameras and match-day staff. Objects whose place was worked out every frame: 583 down to 219. Also, while a room is visited, the hidden stadium is skipped.
- **Each project's replay goes into a different corner** (`SAINI_CORNERS` in `players/shows.ts`, Ryan's idea): top left, bottom left, top right, bottom right, in the order the projects are listed, then round again. The goalkeeper dives the right way each time. Opening a project passes its place in the list (`corner` on the show, `sections/ProjectsContent.tsx`).
- Flicker on the stands, quality held at medium: 0.00 to 0.02% to or from blue, unchanged.

### Pictures for every project (2026-11-24)

Comparing the site with other portfolios and recruiter advice, the most repeated point was pictures: recruiters skim, and a picture makes a project land in seconds. The projects were text only.

- **A gallery in each opened project** (`Gallery` in `sections/ProjectsContent.tsx`): one picture large with its caption, small ones beneath to switch between them, the large one opening full size in a new tab. They load only once a project is opened. Each picture has a description for screen readers.
- **Empyrean:** the live dashboard I built, naming a touched bottle by brand, and a hazard warning. **BHive:** a five-step diagram of the workflow (the tool is internal). **Personal website:** the stadium, a goal replay, the ticket office and the dressing room. All seven come to about 330 KB.
- A short video of the stadium was tried, recorded from the page in the headless browser; it dropped most frames during the camera's flight, so stills were used instead.
- Empyrean now shows the team's HackUMass poster, which Ryan supplied, with a close-up of its live camera frame (a fingertip on a toothpaste tube, named by the system), in place of the dashboard screenshots.

### A sharp crowd in the sections, and a new shared-link picture (2026-12-01)

- **The crowd no longer blurs in close shots.** Ryan found the stands too blurred to enjoy while going through the sections. Three things softened them: the crowd's own long-lens softening, which grew as the camera closed on its subject (now off, `SOFTEN` 0 in `stadium/Crowd.tsx`); the depth of field at the high setting (now a light touch, `bokehScale` 1.1, was 3.2, `atmosphere/Effects.tsx`); and dynamic resolution, which now stops at 80% of the full size (was 70%, `FrameGovernor.tsx`). Flicker on the stands unchanged: 0.02% to or from blue at 8 cm, 0.07% at 20 cm.
- **The picture shown when the link is shared** (LinkedIn's thumbnail) is the floodlit stadium with my name on the home screen's blue plate, in Saira, and a gold-edged line, "A portfolio inside a 3D football stadium" (`app/opengraph-image.tsx`, `shareCard` in `portfolio.ts`, `assets/og/`). It is drawn once at build time.
- **`__look` now wakes the picture** when it has come to rest (`World3D.tsx`): the flicker test had been comparing two frozen frames, which read 0.00%.

### The stands: no smoke on arrival, and backs seen from behind (2026-12-01)

- **No more smoke on arrival.** The store's `cheerAt` started at 0, the same as the page's clock, so for the first 13 seconds of every visit the site behaved as if a goal had just gone in: blue and white smoke hung in the main stand. It now starts far in the past (`app/lib/store.ts`).
- **Fans seen from behind show their backs.** The crowd's pictures face the pitch, so from high in a corner the stand below looked empty. A fan the camera sees from the back now uses the picture of the same person from behind (`crowd-back-*-small.webp`, half size; `fromBehind` in `stadium/Crowd.tsx`), allowing for the fans drawn mirrored. At the steepest angles the cards still turn edge-on.
- Tried and left out: less haze and stronger shirt colour on the distant stands. The gain was slight and flicker to or from blue rose from 0.07% to 0.10% at 20 cm.

### Banners on the tier fronts, and smoother idle motion (2026-12-01)

- **Fans' banners over the fronts of the upper tiers** (`stadium/TierBanners.tsx`): 21 cloths, 5 to 8 m wide, in the club's colours (white with a navy band, navy and gold, royal and white halves, a royal sash, gold and navy) and Canada's flag. No words and no crests. They hang from the top of each tier's front wall, with broad folds, a slight sag along the bottom and the shade of the tier above, and keep clear of the GitHub board. One instanced mesh; flicker on the stands unchanged.
- **Smoother idle motion on quick machines** (`FrameGovernor.tsx`, `SMOOTH_IDLE_UNDER`): the drift round the stadium, the players' idling and the crowd's sway were drawn at 30 a second once the visitor stopped moving; on a machine that draws a picture in under 9 ms they now run at the full rate. Slower machines keep 30, to stay cool.

### Smoother motion: no freezes on entering rooms, even frame pacing (2026-12-01)

Ryan asked for smoother animation and for a long research pass. A research agent read about forty sources (three.js forums and source, Chrome and Khronos notes, Unity/Godot frame-pacing write-ups, a frame-timing study). Measured first, walking through a visit in a browser and timing every frame:

| moment | before | after |
|---|---|---|
| entering a room (Skills) | one freeze of 2.5 to 3.4 s | longest pause 0.43 s, behind the curtain |
| entering another (Awards) | 2.2 s | 0.73 s, behind the curtain |
| goal replay, flights between nearby places | steady 60 | unchanged |

What was found and done:
- **The room freezes were shader compiling.** A room needs 20 to 65 shaders; three.js compiled them all on the spot at the first draw, and on Windows the browser waits for the graphics driver inside `getProgramParameter`. Now (`rooms/Rooms.tsx`, `warm.ts`): the room is built with its surfaces hidden, its shaders are compiled in the background (`compileAsync`, parallel compiling), its pictures are sent to the graphics chip one a frame, and its surfaces are revealed a kind at a time while the curtain stays drawn (`warming` in the store; the curtain waits up to 4 s, `WARM_MAX` in `WorldShell.tsx`).
- **Two traps found on the way (the research agent spotted the first).** Compiling a room against the full scene counted its lights twice, so every program was built for the wrong number of lights and never used; it is now compiled against a stand-in scene without lights. And at the "high" setting the picture goes into an off-screen buffer first, which needs different programs; the warm-up now compiles for that.
- **Room pictures were decoded on the main thread** the first time they were drawn. The surface photos now decode off it (`ImageBitmapLoader`, `rooms/surfaces.ts`), the people's sheets decode before use (`clerk.ts`), and both are fetched and decoded when the page is idle after loading (`WarmUp` in `World3D.tsx`), which also compiles everything in the stadium not yet drawn.
- **Shader error checking is off in production** (`checkShaderErrors`): it made the browser wait for each shader.
- **Even frame pacing on slow machines** (`HALF_RATE` in `FrameGovernor.tsx`): the screen's rate is measured from the frame gaps; when the full-rate frame rate stays under 80% of it, frames are held to half of it, an even 30 on a 60 Hz screen, instead of an uneven 35 to 45 that judders. It lets go once drawing is quick again. Tested by slowing the browser: 40 a second with gaps of 22 to 30 ms became 30 with gaps of about 33.
- **No jump after a pause** (`stepOf` in `activity.ts`): coming out of a rest, the first frame used to count the whole pause (up to 0.1 s), so motion jumped forward as it started; it now counts as one ordinary frame, and steps are held under 50 ms, so a slow frame slows motion rather than skipping it. Used by the camera, the shared clock, the players, rain and fireworks.
- Measured and left: flights to About and Projects still show one pause of 60 to 150 ms on this machine (first drawing of things only seen there). Flicker on the stands unchanged.

### A clear crowd in About, and even motion on every machine (2026-12-01)

Ryan found the stadium still a little laggy, on his laptop and on a friend's fast Mac, and the crowd behind him in About "just looks like straight pixels". Before changing anything: the About view captured at an ordinary and a sharp (Retina) screen; two well-known 3D portfolios measured the same way in a browser (Bruno Simon's and Henry Heffernan's: picture size against the screen, smoothing of edges, frame steadiness); and a research agent read the published workings of those and other admired sites, three.js and R3F notes, and frame-pacing and alpha-cutout write-ups (sources at the end).

What was wrong, and what changed:
- **The crowd was simplified by distance, not by size on screen** (`stadium/Crowd.tsx`, `REFERENCE`, `uLens`). Far fans are drawn as solid patches of colour, which stops a wide shot flickering. About's camera has a long lens (29°): fans 60 m away fill forty pixels there, yet were still drawn as patches, so the stands became a mosaic of blocks. The crowd now judges each fan by how big he looks: a fan is treated as if he were at the distance where he would look this big in the view round the stadium. The wide shots are unchanged (flicker 0.02% at 8 cm, 0.07% at 20 cm, as before); in About every fan is a person, at both screen kinds. The haze still goes by real distance.
- **Thin parts of distant fans wasted away.** Each smaller copy of the crowd picture averages a fan's outline with the space round it, so arms and the edges of hair fell under the cut-off. The outline is made bolder by how many sizes down the copy is (after Ben Golus's alpha-to-coverage article and Ignacio Castaño's "Computing alpha mipmaps").
- **The picture was drawn smaller than a sharp screen.** On a Retina screen the site drew 1.25 to 1.75 dots per page pixel, which the browser then stretched to 2: soft, and fine detail turned to moiré. Both portfolios measured draw the full 2. Now `high` draws up to 2 and `medium` up to 1.5 (`DPR` in `World3D.tsx`), and if a machine cannot keep up, the picture steps to 1.5 and then 1 (whole steps, never under one dot per page pixel; before, it shrank in tenths, down to 80% even on an ordinary screen, which blurred it).
- **The frame governor judged speed by timing the drawing, which fails on a Mac** (`FrameGovernor.tsx`, rewritten). A Mac's graphics chip draws after the browser has moved on, so the timing read almost nothing; the half-rate lock then let go and caught again every few seconds. It now counts the pictures actually drawn each second against the screen's own rate (measured from frames on which nothing is drawn, rounded to a usual rate: 60, 120...) and steps down a ladder: a smaller picture, then an even half of the screen's rate (a third or a quarter on a 120 Hz screen), then smaller again, then the quality level. Every so often it tries one rung up; a failed try doubles the wait (6 s up to a minute), and a good one does not shorten it, so the rate changes less and less. 49 a second on a 60 Hz screen, which judders, now counts as falling behind (`LADDER.fallsBehind` 0.88).
- **Idle motion no longer drops to 30 a second.** The drift round the stadium went from 60 to 30 when the visitor stopped moving: motion that changes pace as it goes reads as a stutter. It now runs at the same rate as everything else, until the picture rests.
- **The picture answers the pointer a frame sooner.** The governor used to ask R3F for a picture, which R3F drew on the next frame; it now draws it itself, in the same frame (`advance`). The first try at this hung the page: drawing runs the scene's own code, which can wake the governor, and with no next frame booked yet it started a second loop, and those more. The next frame is now booked before drawing.
- **Dragging the view follows the hand closely** (`CameraRig.tsx`): it trailed a quarter of a second behind, like dragging through water; now about a twelfth, still eased.
- **Edges were smoothed twice at "high"**: once by the canvas and again by the effects' own buffer, on every dot of the screen. A visit that starts at "high" now makes its canvas without smoothing; if it later steps down, the picture still goes through a smoothed buffer with the grade and nothing else (`Smoothing` in `atmosphere/Effects.tsx`; `warm.ts` compiles for it).
- **The film grain over the picture is gone** (`app/globals.css`). It was blended over the 3D view with `mix-blend-mode: overlay`, which makes the browser mix the two again every frame over the whole screen, and at 7% it could hardly be seen.

Measured on this laptop (Intel Iris Xe, 1280 x 720 in the test browser):

| | before | after |
|---|---|---|
| About's stands | a mosaic of flat blocks | individual fans, 1x and 2x screens |
| overview, pointer moving | uneven, 45 to 50 a second (gaps 19 to 24 ms) | an even 30 (gaps 33 ms) |
| About, flights, goal replay | 60 | 60 |
| picture size on a Retina screen (medium / high) | 1.25 / 1.75 | 1.5 / 2, down to 1 if needed |
| flicker on the stands | 0.02% / 0.07% | 0.02% / 0.07% |

- A note on the room freezes logged above: they depend on whether the browser has compiled these shaders before. In a fresh browser the first room's longest pause is about 1.2 s, before this change and after (measured side by side); with the browser's shader store warm it is 0.25 to 0.8 s. Either way it happens behind the curtain.
- From the research, not done yet: distance-field outlines for the crowd (stay crisp however close the lens), compressed GPU textures (KTX2, less memory and quicker to load), and a cheap blur on the far stands during close shots, as broadcast lenses do.
- Sources: Bruno Simon's folio-2025 (`Viewport.js`, `Rendering.js`, `Ticker.js`); Henry Heffernan's portfolio-website; R3F's scaling-performance notes and drei's `PerformanceMonitor`; MDN's WebGL best practices; the three.js forum on fractional pixel ratios; Android's frame-pacing guide; Golus and Castaño on alpha-tested mipmaps; react-postprocessing on antialiasing; Codrops case studies (HAOQI on one drawing loop for page and 3D).

### The view round the stadium at 60 on a laptop's built-in graphics (2026-12-01)

Ryan asked to keep going until the view round the stadium runs at 60 on his laptop (Intel Iris Xe; its screen is 1920 x 1080 at 125%, so 1.25 dots per page pixel). Before this, it held an even 30 there.

How it was measured. The first method, drawing the picture and waiting for the graphics chip to finish, gave numbers that could not be trusted on this machine: the same unchanged picture read 7 ms one moment and 17 the next. It was replaced by the graphics chip's own clock (timer queries), each change alternated with "as built" three times, and then by counting real frames with the frame governor held at its top rung (`?ladder=off`, a new test switch).

Where the time went, at 1 dot per page pixel (1536 x 864), about 18 ms on the graphics chip:

| | ms |
|---|---|
| filling the picture with 4x edge smoothing, everything else flat | about 12.5 |
| the crowd's shading | 2.6 |
| the pitch, boards and players' shading | 1.6 |
| the shadow pass (the players, ball and goals) | 1.1 to 1.8 |
| the stadium shell's shading | 1.0 |
| the two floodlights, on every lit surface | 1.2 |

What changed:
- **The crowd is drawn before the rest of the stadium** (`renderOrder` in `stadium/Crowd.tsx`): the graphics chip then skips the seats and steps behind each fan instead of drawing them and painting the fan over them. 1.2 ms.
- **Seats behind fans** (`stadium/Seats.tsx`): 95% of seats have a fan in front of them. Where a block of seats looks far off, the taken seats are no longer drawn; where it looks near (by its size in the picture, `lens.ts`), they are, because their backs hide the legs of the row behind (left out, the close shots showed legs on bare steps). Very near they are the detailed seat; a little further, the plain block (as the detailed seat, the seats just below the camera in the view round the stadium cost 1.4 ms). About 3 ms in all.
- **The crowd's lighting is worked out at the corners of each fan's card** rather than for every dot (`CORNER_LIGHT` in `stadium/Crowd.tsx`), by three.js's own formulas: a card is flat and every light is far away, so the result is the same. And the light from the sky reaches the crowd as nine numbers worked out once from the sky picture (`stadium/skyLight.ts`, spherical harmonics) instead of four look-ups of the picture for every dot. The crowd's shading went from 2.6 ms to under the cost of an unlit picture. Compared picture by picture, by day each stand is within 3% of its old brightness (the nine numbers against the picture), at night within 0.3%.
- **Distant fans drawn as solid patches no longer read their outline** (a second look-up of the picture they do not need).

Measured and left as they were:
- The 4x edge smoothing costs 8 ms at full size, but without it the flicker on the stands doubles or triples (0.02% to 0.06% at 8 cm, 0.07% to 0.13% at 20 cm).
- The floodlights cost 1.2 ms but light the pitch 16% brighter even on a clear day (much more with the roof closed or under cloud).
- The shadow pass costs about the same whatever casts the shadows: switching to a second drawing target and back seems to be the cost on this chip.
- The 233 small pitch-side parts looked like 14 ms with the first method; with the graphics chip's clock, about nothing.

Result, real frames with the pointer moving:

| view round the stadium | before | after |
|---|---|---|
| at 1 dot per page pixel | 53 a second | 59 to 60 |
| at 1.25 (this laptop's full sharpness) | 38.6 | about 45 |
| `npm run measure` (1280 x 720), by day / at night | 33.0 / 30.1 | 60.3 / 60.1 |
| walk-through, home screen | an even 30 (gaps 33 ms) | 60 (gaps 16.6 ms) |

Triangles drawn in the view round the stadium: 1.03 million before, 590,000 after.

On Ryan's screen the frame governor tries the full 1.25 first, sees it cannot keep up and settles at 1 dot per page pixel, at a steady 60. Flicker on the stands unchanged (0.02% / 0.07%).

### Rooms: a short curtain, and the stadium at full rate after them (2026-12-02)

Ryan asked for the rooms to be smooth too. Settled in a room, every room already drew at a steady 60 at both picture sizes (4 to 7.5 ms a picture on the graphics chip). What was rough was getting in and out. Measured as a visitor sees it (the test browser told not to ask for reduced motion, so the curtain is used):

- **The curtain stayed drawn about 4.5 s for every room**, because the room was not ready before the 4 s limit. The room's pictures were sent to the graphics chip one a frame, 120 to 160 of them, most already there; its surfaces were shown one material every two frames, up to 616 in the dressing room; and it was all built afresh on every visit.
- **Back in the stadium, the picture dropped to half rate** and could stay there for up to a minute. Two causes, both found from a log of the frame governor's choices (`__activity.ladderLog`): React drew the 3D canvas again on every new section, which set its picture size back to the canvas's own and undid the governor's choice without it knowing; and the governor kept one rung for the rooms and the stadium alike, so a cheap room let it climb to the sharpest picture and the stadium then fell two rungs at once. A few slow frames after a cut also counted as a slow machine.

What changed:
- **Rooms stay built** after a visit, hidden while the visitor is elsewhere (`rooms/Rooms.tsx`): their shaders and pictures stay ready, so a return visit needs no getting ready. Hidden, a room is not drawn, its lamps light nothing, it is out of reach of clicks (three.js aims clicks at hidden things too: it is taken off every layer), it skips three.js's per-frame placing of its parts, and number 8 is not animated there (`players/RoomSaini.tsx`).
- **A room starts being built the moment the view starts to cut to it**, while the curtain closes (`upcoming` in the store), not after. Built while the stadium is still the scene, it is compiled with a stand-in for the rooms' own reflected light (`roomLight` in `warm.ts`, the same size as the real one, `ROOM_LIGHT_SIZE`), as shaders are built for one kind of reflected light or the other; and the stadium's own warm-up leaves hidden rooms out, so it cannot give their materials the stadium's shaders.
- **Getting a room ready is quicker**: pictures already on the graphics chip are skipped and the rest sent several a frame (`TEXTURE_BUDGET`); the surfaces are shown a few shaders' worth at a time, grouped by shader (the dressing room has 616 materials but 17 shaders), the batch growing while frames stay quick (`REVEAL`); parts that arrive after the room was built (number 8, people whose pictures loaded late) are gathered and got ready before it is shown; and the curtain stays drawn a few more pictures (`SETTLE_FRAMES`) and until the graphics chip has caught up with everything queued (a fence in its queue; `CATCH_UP_MAX`), as its driver finishes some shaders in a process of its own and the first pictures after the curtain waited for it.
- **The frame governor** keeps a rung for each place (the stadium, each room); puts back its picture size if the canvas changes it; counts a single long frame as an ordinary late one (`LADDER.hitch`); and needs two slow stretches in a row before stepping down, unless far behind (`LADDER.farBehind`). The 3D canvas is no longer drawn again by React when the section changes (`memo` in `World3D.tsx`). The curtain's 4 s limit is now kept by the clock (`WorldShell.tsx`): a busy page runs timers late.
- A bug on the way, caught by the test pictures: a page opened straight onto a room crashed into the flat view (a value used before it was declared); fixed before committing.

Measured on this laptop (Intel Iris Xe, 1536 x 864 at 1.25):

| | before | after |
|---|---|---|
| curtain, first visit to a room | 4.5 to 4.7 s | 2.1 to 3.1 s |
| curtain, a room visited before | 2.0 to 3.4 s | 0.4 to 0.6 s |
| pauses after the curtain opens | up to 167 ms | none |
| the stadium after the rooms | half rate, for up to a minute | its own rung, full rate |

- Tried and left out: building the rooms ahead while the picture rested. It brought a first visit's curtain down to 1.1 to 1.6 s, but building a room takes the page away for 0.1 to 0.4 s at a time (measured, several times a room), and a visitor who moved just then saw the stadium freeze (the visit walk-through caught freezes of 0.7 to 1.1 s). A first visit still spends 1.5 to 2 s compiling the room's twenty or so shaders, which this graphics chip does largely one after another, behind the curtain.
- New measuring figures: `__activity.lastWarm` (each step of the last room's getting ready) and `__activity.ladderLog` (the governor's last choices and why).

### Rooms: lit alike, and got ready ahead while the picture stands still (2026-12-02)

Ryan picked the next step from the summary page: a shorter first visit to a room. After the last change a room visited before opened in half a second, but a first visit kept the curtain drawn 2 to 3.5 s. Measured where that time went, the click to the curtain opening, a step at a time:

- **Nearly all of it was the graphics chip compiling shaders**, about a tenth of a second each, largely one after another, and drawing the stadium at half rate while it does. A first visit compiled 19 to 24 shaders.
- **No two rooms shared a shader.** three.js builds every shader for the number of lamps lighting it, and the rooms had two, three, four and six. Lit alike, the four rooms would need 29 shaders in all instead of 85, and after the first room each would need one to three of its own.
- **Number 8's shaders were compiled on the spot**, one after another, in the first picture after the cut (up to 1.7 s of a frozen page behind the curtain). On Windows they cannot be finished in the background at all: the browser finishes a shader at its first draw for the form his bones come in.
- A test showed that compiling in the background, with the stadium moving, halves its frame rate while it lasts. So getting rooms ready ahead can only happen while the picture stands still.

What changed:
- **Every room is lit alike** (`ROOM_LAMPS` in `warm.ts`, `lightAlike` in `rooms/Rooms.tsx`): one sky lamp and at most four lamps; a room with fewer is given spare ones, unlit. Each lamp past four made the first visit about a second longer (six lamps a room was tried: 4.1 to 5 s for the first room). The trophy room had six: its four lamps over the cases became two, one between each pair, lower, further forward and twice as strong, placed by comparing pictures until the awards were lit as before; and the lamp of the cup that rises in the Easter egg is never hidden now, only dark: a lamp coming and going made every shader in the room compile again, a freeze of a second or two as the egg began.
- **Rooms are built ahead while the picture stands still** (`still` and `AHEAD` in `rooms/Rooms.tsx`): on the start screen, or once the picture rests. One room at a time, built by React in small slices (a transition), then compiled a part at a time with a stand-in for the rooms' lighting (`roomRig` in `warm.ts`), two shaders at a time, its pictures sent, and each kind of surface drawn once into a one-pixel picture nobody sees (`rehearse`, `rehearsalTarget`), so the browser finishes those shaders too. If the visitor moves, it stops between steps. (Building ahead was tried earlier the same day and left out, for freezes of 0.1 to 0.4 s when the visitor moved; built in slices, a few shaders at a time and only while the picture stands still, the worst left is a few slow frames, below.)
- **Behind the curtain, on a visit to a room not ready**, each kind of surface is drawn out of sight as soon as its shader is ready (`drawAsReady`), so the browser's finishing of number 8's shaders goes on while the rest compile (without it, lit alike, the first room came out half a second slower than before); and parts that arrive late (the people, the signs once the font is in, number 8's own materials) are hidden until they are ready, not compiled on the spot.
- Two things that would have spoilt building ahead: every change to the shared store sets the picture moving for 1.2 s, and the loading bar's figure was written with each picture a room loaded (`LoadWatcher` in `World3D.tsx` now stops once the stadium is up); and recolouring the people in the rooms took up to a third of a second at a stretch (`personPicture` in `rooms/clerk.ts`: the colour curves are now tables, the empty dots round a figure are skipped, and the work is done a few milliseconds at a time, except behind the curtain).

Measured on this laptop (Intel Iris Xe, 1536 x 864 at 1.25), the old and new builds side by side, in turns; the laptop was hot after hours of tests, and the same room varied by a second from one try to the next:

| curtain | before | after |
|---|---|---|
| first room, clicked straight in | 2.9 to 5.5 s | 2.0 to 3.4 s |
| each room after the first, clicked straight in | 2.0 to 2.9 s | 0.6 to 1.0 s |
| every room, after 8 s on the start screen | 2.2 to 3.2 s | 0.7 to 0.9 s (once the first room 2.2 s, the laptop hot and 8 s too short to finish it) |
| every room, after the picture has rested | 2.1 to 3.3 s | 0.6 to 0.8 s |

- A visitor who moves just as a room is being built ahead sees a few slow frames (the worst 83 ms), once.
- The stadium is unchanged: `npm run measure` 55.6 to 60 pictures a second over the stadium, 60 in About.
- New measuring figures: `__activity.lastWarm.ahead` (whether the last room shown had been built ahead).

### Ryan's answers on the open calls (2026-12-03)

Ryan went through the calls made on his behalf on 2026-11-23 and since:

- Kept as they are: the "Season stats" numbers in the ticket office; the short names on the trophy-room plaques and its subtitle "Scholarships · Awards · Service"; the fireworks Easter egg saying "What a night!" (no opinion either way); his own figure (skin tone, goatee and build); and the trophy room's two lamps over the cases (2026-12-02).
- Changed: the dressing-room carpet is blank, the "RS" taken off (`carpetTexture` in `rooms/DressingRoom.tsx`).

### When the 3D tour can't open, the match view says why (2026-12-18)

Ryan could not get into the 3D tour on his laptop: the site opened on the match view, and "3D tour" flashed the stadium's page and went straight back. His iPad was fine.

- **The cause was his Chrome, not the site.** Chrome had been open since 2026-12-11. On 2026-12-12 at 22:33, as the laptop woke from sleep, its graphics process restarted with graphics switched off (`--use-gl=disabled`), and Chrome keeps it so until it is restarted. WebGL was missing on every site, example.com included. A fresh Chrome on the same laptop opened the tour normally (about 18 s on a first visit).
- **What the site did wrong:** with no WebGL it quietly chose the match view, and "3D tour" tried, failed, and dropped the visitor back with no word of why. A recruiter in the same state would think the site broken.
- **Now:** a visitor who would have had the tour is told on arrival, in a note at the top of the match view, that the browser's 3D graphics are off and that restarting the browser or turning on hardware acceleration usually brings them back. The "3D tour" and "Enter the 3D stadium" buttons check for WebGL first and show the note instead of bouncing (`enterTour` in `app/lib/view.ts`). If the 3D world itself stops with an error, the fallback to the match view says so too. The note closes with its own button.
- Checked in Chrome with WebGL switched off, with the 3D world made to fail as it starts, and in a normal Chrome (no note).


### The new address: ryanraisaini.com (2026-12-18)

- Ryan bought `ryanraisaini.com` on Cloudflare (renews each December). In Cloudflare's DNS, an A record for `@` points to `76.76.21.21` and a CNAME for `www` to `cname.vercel-dns.com`, both DNS only (grey cloud), so Vercel issues the certificate.
- In the Vercel project, `www.ryanraisaini.com` is the main address and `ryanraisaini.com` redirects to it (308).
- `profile.siteUrl` is now `https://www.ryanraisaini.com`, so the sitemap, robots file, link previews and `/api/about` use it. The README and the examples in `scripts/shots.mjs` and `scripts/measure.mjs` point to it too.
- The old addresses, `ryansaini.vercel.app` and `personal-site-olive-tau.vercel.app` (Vercel's first address for the project), redirect to `www.ryanraisaini.com` (308, keeping the path). This is set on each domain in the Vercel project, not in the code.
- `ryansaini.vercel.app` and `personal-site-olive-tau.vercel.app` still work.

### The résumé in a new layout, and tailored versions (2026-12-18)

- Ryan asked for his résumé to follow a friend's (the same LaTeX template, laid out a little differently), with his website at the top and Ten Deep added.
- **The header** now reads: ryanraisaini.com | LinkedIn | GitHub | email. "Brampton, ON" came off to make room.
- **Entries are one line**, "Role · *Company* · Place" with the date on the right, as in the friend's. The renderer and the page both read the " · " form (`scripts/resume-pdf.mjs`, `ResumePage.tsx`); an entry with no subtitle or location is drawn as one line. Coursework moved from the skills to a bullet under Education.
- **Ten Deep** joins the projects. Its numbers come from its code (20,000+ player-seasons, 700+ tests, 11 languages, live rooms for up to 8 kept in sync by 800 ms updates, ratings fitted to Basketball-Reference) and from Ryan (a peak of 350+ players).
- **Tailored versions** for applications: `app/data/resumeVersions.ts` (data, product, software, AI, QA and Fanatics). `npm run resumes:tailored` writes them to `resumes-out/`, which git ignores; the site never shows them. The PDF drawing moved to `scripts/resume-pdf.mjs`, shared by both builds.
- The ticket office's picture of the résumé was taken again (`npm run resume:image`).

### Tailored résumés keep the original words (2026-12-21)

- Ryan's rule: a tailored résumé changes only the order of sections and bullets and how many bullets are kept. Every version in `app/data/resumeVersions.ts` is now picked from the bullets of `app/data/resume.ts` by position; the reworded bullets and extra skills lines are gone (the earlier Fanatics wording is in git history).
- `npm run resume:latex` writes the original résumé as LaTeX, unchanged, for the per-posting tailoring tool.
- Later the same day: every version keeps the base layout too (Education, Experience, Projects, Leadership; entries in place). A version now only reorders and trims the bullets inside each entry, set per entry in `makeVersions`.
