# Paper flight

This document covers Akshit Jain’s portfolio at `/`. The previous [terminal design](../../DESIGN.md) remains part of the lunar mission at `/mission`.

## The cover

![Akshit’s project computer and rocket](cover.jpg)

Swipe the computer sideways or tap the left or right half of its keyboard to browse seven projects. Each has a pixel illustration and a short description on the screen. Tap the monitor or the title beneath it to open the selected project. The chevrons and keyboard arrows also cycle through projects. Enter opens the selection.

The rocket opens LLM Dock directly. The paper plane starts flight mode. The original city landmarks are joined by a circuit of eight wonders.

Select the floating network, data cube or oscilloscope to try an experiment. The network computes XOR, the cube groups a sample dataset with K-means, and the oscilloscope lets you fit a line with gradient descent. The ML lab link also opens the experiments. They run locally with fixed sample data and work without WebGL.

Doodle opens an optional drawing pad. Only visitors can put a mark on the plane. The notebook opens all seven projects, the biography, résumé and contact information without requiring a flight. The small moon inside it opens the earlier rover experience.

## Flying the circuit

![The runway at Home field](runway.jpg)

[See the flight controls on mobile](mobile.jpg).

Select **Fold & fly** and then **Take off**. Fly straight through India Gate for the LLM Dock runway. At the approach prompt, hold S or the down arrow to descend. For fine adjustments, hold Space. Touching the pavement opens the project after a short ground roll.

| Action | Keyboard | Touch or pointer |
| --- | --- | --- |
| Take off | W or up arrow | Take off |
| Turn | A and D or arrows | Drag sideways or use direction buttons |
| Climb and descend | W and S or arrows | Drag vertically or use direction buttons |
| Boost and brake | Shift and Space | Hold the lightning or brake button |
| Look around | Hold Q or E | Right-drag, or drag while parked |
| Zoom | | Scroll wheel |
| Loop and roll | L and R | Flight toolbar |
| Choose a destination | M and tab through the map | Atlas or a floating airport label |
| Pause | P or Escape | Pause button |

### Eight wonders

The playable world spans one kilometre. Select **8 wonders** at the runway or **Atlas → 8 wonders** during a flight. **Start nearby** lines up a manual approach and **Compass only** sets a bearing from your current position. Fly within 40 metres of the centre of any wonder in manual flight to mark it in the atlas. The radar diamonds turn gold as you visit them. Progress stays in the browser and appears on the flight postcard.

The outer circuit includes the Taj Mahal, Great Wall, Colosseum, Petra, Machu Picchu, Chichén Itzá and Christ the Redeemer. The eighth wonder is this website. Fly through the giant computer screen to see the home runway on the other side.

The garden gate at the Taj Mahal, the watchtower in the Great Wall, the Colosseum’s two arena gates and both arms of Christ the Redeemer all have room for a paper plane. **City sights** offers manual approaches to the original landmarks, including India Gate and the Eiffel Tower. Both axes of the Eiffel Tower are open. Approach the centre of an opening from either direction and hold level. The plane can still climb, descend and bank within the limits of the structure.

### Phone steering

On the runway, tap **Tilt** and then **Enable tilt**. Allow motion access if prompted and hold the phone still in a comfortable position until the dot is ready. Try moving the dot and tap **Done**. Lower the left or right edge to turn, raise the top edge to climb and lower it to descend.

Rotating between portrait and landscape calibrates the controls again. Use **Tilt on** and **Recenter** when changing your grip. Dragging or pressing the arrows takes priority. Touch controls also work if motion access is unavailable or you prefer to leave tilt off.

### Flight dynamics

The paper dart folds from a rectangular sheet. The wings flex with speed and turning load. Steering banks the plane before it changes heading, and a faster pass needs a wider turn. The glider trims level with the controls released. Climbing costs speed, descending restores it and the nose lifts just above the runway to soften the landing.

For a loop, build speed and leave clear space above, behind and in front of the plane. The loop follows a vertical circle and trades speed for height. If there is too little room, the aircraft stays on course. The camera follows with a small delay. When sound is enabled, wind responds to turns and speed.

**Fly myself** is the default map mode. Selecting an airport sets a compass bearing. It never starts the engine or commands touchdown. The pilot can fly across the runway at low altitude and continue. The entire 19 m × 84 m strip accepts contact. Contact keeps the aircraft’s lateral position and heading. Ground steering and braking determine where the plane stops, bounded by the edge of the strip. The next departure starts at that spot.

**Guided landing** is optional. Guidance steers toward an approach point and uses the same surface contact model. Steering, changing altitude, braking or boosting cancels guidance in flight. Outside the airfields, terrain clearance and a gentle boundary turn keep the world approachable. The glider looks ahead along its velocity, slows near steep obstacles and limits vertical corrections. It can slide alongside an arch without jumping onto the roof. The camera moves in when scenery blocks the view and eases back out when the path clears.

Fly home or land at the home field to make a postcard. Each visited project earns a stamp on the postcard. Doodles and postcard downloads stay in the browser.

## The city and its secrets

Each project has an exhibit across the runway from its terminal. Look for the tracking dish and satellite at LLM Dock, the database at Qurate, headphones at The Therapist, a record deck at Kadabra, the terminal at Browser OS, a turbine at ElectraX and a loaf at Bread. The camera turns to the exhibit on landing. Take off again from the spot where the paper plane stopped.

A changing breeze moves the plane sideways and vertically in manual flight. The avenue is sheltered and the air settles below four metres. Windsocks use the same local weather. The Great Wall follows a continuous ridge, with a two-way pass and lanterns after dusk. Cars follow closed circuits along the city streets. Birds, traffic, walkers and airfield lights use instanced meshes. The compact city uses fewer actors, simpler distant buildings and a lower pixel budget.

The glint near the rocket and the Case 07 tab inside the notebook open Operation Firefly. Each of the three puzzles has a hint, unlimited retries and no time limit. Finishing unlocks the aurora in evening mode and a postcard stamp. Replay keeps the reward. Flying through India Gate earns another stamp. The last stamp appears when you open every project in a single visit. The current puzzle, aurora and arch discovery are stored under `paper-flight-discoveries` in the browser when storage is available.

![Firefly reward over the satellite and tracking dish at LLM Dock](firefly.jpg)

## Rendering and access

- Fraunces sets the headings. Manrope sets descriptions, Caveat marks personal notes and IBM Plex Mono sets the instruments.
- The sky, aircraft and scenery use Three.js with WebGL 2. The cover has a static render for loading and for browsers without WebGL. The return postcard sits on a sunlit desk at dusk.
- Sound starts muted. Reduced motion stops automatic cover motion and skips folding and aerobatics. The notebook remains available without WebGL. The résumé and contact pages have server-rendered links for visitors without JavaScript.
- LLM Dock is a solo project. Its playable example is a simplified alignment and braking game. The actual simulator and video are linked separately.

## Development

Use `npm ci` and `npm run dev` locally. Run `npm test` to check both city detail levels, all guided routes, wind, the openings and their rendered wing clearance, manual landing, rollout, low passes, compass behaviour, boundaries, phone steering and ML experiments. Use `npm run build` for a production build.

The catalogue is in `components/stations.ts`. Inside `components/flight`, see `atlas.ts` for routes and passage measurements, `wonders.ts` for the outer circuit, `models.ts` for city landmarks, `workstation.ts` for the cover, `display.ts` for the screen artwork, `delhi.ts` for the full city, `airspace.ts` for camera and rendering, and `navigation.ts` for the flight model. The original [concept sketches](README.md) predate the project computer and manual runway controls.
