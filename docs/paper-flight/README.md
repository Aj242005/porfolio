# Air Mail from Delhi
### A playable portfolio for Akshit Jain

**One sheet leaves Akshit’s desk as a letter of introduction. It comes back as a record of the visitor’s flight.**

These are the original concept frames. See the [implemented experience and controls](DESIGN.md) for the current design. The current version opens on a 3D computer that displays the projects. It includes a plain paper plane, an interactive notebook, international landmarks and manual runway landings.

## 1 · The letter

![Akshit’s desk by an open window in Delhi, with a sunlit sheet bearing his name and a Fold and fly control.](desk.jpg)

A breeze lifts one corner of the page. A pencil rolls a few millimetres and stops against the notebook. The visitor sees Akshit’s name, his work in AI and machine learning, and four links. Anyone looking for a project, a biography, a résumé or a way to get in touch can go straight there.

**The personal touch.** Pick up the pencil to draw a little mark in the margin. A star, an initial, a terrible drawing of a cat. Let the visitor undo it or leave the page blank. Keep the drawing on the device.

Pull the corner, tap **Fold & fly**, or press Enter. The paper folds in three clean movements. The mark is now on the wing. For a second the plane rests on the sill. Then the curtain lifts and out it goes.

## 2 · The city

![The paper plane flying above a handmade Delhi with a route towards Qurate and LLM Dock.](flight.jpg)

The camera slips behind the plane. The Delhi postmark becomes a real archway in the landscape. A little yellow auto crosses the street below. The paper trees buckle gently in the breeze. Fly through India Gate and a flock of tiny folded birds joins the formation for a few seconds.

The plane glides by itself. Drag or use the arrow keys to bank, or tap a destination to let the plane find its way. If the visitor leaves the controls alone, a gentle updraft carries them toward the featured project. Missing a turn simply brings the plane around.

**The short flight** takes about a minute. Leave the desk, discover LLM Dock, try the approach, return home. **The long flight** has no timer. Follow any trail, revisit a project, or turn back at any time. The notebook opens a searchable project index with direct links to the same case studies.

## 3 · From Delhi to orbit

![A miniature paper spacecraft facing a gold docking port, alongside project details, source and demo links.](dock.jpg)

The clouds thin to tissue paper. The blue sky deepens into navy cardstock. Pinpricks of light shine through it. The visitor’s plane is still there, with the same mark on the wing.

**LLM Dock** gets the longest stop. The question on the note reads *When is it safe to dock?*

1. Slide the plane into alignment with the gold port. A dotted line shows the projected approach.
2. Hold to approach and release to brake. Come in too fast and the controller stops the plane. A pencil line marks where braking needed to start. Try again immediately.
3. Choose **Show me** to watch a guided pass. Two annotations explain which maneuver the planner proposes and why the local controller accepts or brakes.
4. On capture, the paper clips together with a soft click. A tiny blue satellite stamp appears on the wing.

This is a simplified illustration of the control problem. The [actual simulator](https://github.com/Aj242005/llm-dock) uses a language model, an optional PPO advisor, local controls and a default 2 cm capture threshold with speed and alignment checks. The visitor can [watch Akshit’s demo](https://www.loom.com/share/fc396b5ea4f344659464c48dba367314) or open the source immediately. The case study identifies Akshit as the sole developer.

### Other stops

Each stop has one gesture that explains a design choice. Examples use local sample data. The first build should give LLM Dock, Qurate and Bread the richest interactions and make all seven projects readable from the start.

| Project | What the visitor can do | What they learn |
| --- | --- | --- |
| Qurate | Ask a sample question at a floating library and pull out the matching records. | How a natural-language question becomes a database query. |
| Bread | Feed a line of code through a hand-cranked paper press. | How a lexer splits source into tokens before translation into C++. |
| Kadabra | Wind a cassette to move songs between two reels. Watch the queue pause and resume. | Why a playlist transfer must respect API limits. |
| Browser OS | Rearrange paper windows on a floating desktop and reopen a minimized task. | How a window manager preserves state. |
| ElectraX | Place a charger on a paper street map, then reveal parking and population layers. | Why the busiest street may be a poor place for a charger. |
| The Therapist | Turn the pages of a scripted exchange and compare replies with and without earlier context. | How conversation history changes a response. No personal input or live counseling. |

The notebook’s **About** tab opens to a route map from Akshit’s DRDO work and a marked-up page linking to his IEEE paper. A small moon doodle in the margin can open the original rover experience as a bonus.

## 4 · The return address

![The desk at blue hour with an unfolded, stamped postcard, a Write back button and Save postcard link.](home.jpg)

At dusk the plane sails through the same window. The coffee is cold. The lamp is on. Each fold opens in reverse. A dotted line connects just the stamps the visitor collected, in the order they visited. The little drawing they made at the start is the signature on their side of the postcard.

> Thanks for flying.<br>
> I’d love to hear what you’re building.<br>
> — Akshit

**Write back** opens an email draft that the visitor controls. **Save postcard** downloads a locally rendered image of the trip. **Fly again** starts a fresh sheet. The résumé remains a clean, separate download. Visiting one project is enough for a complete ending.

## How it should feel in use

- **Motion** comes from the physics of paper. Fold along real creases, let the wings flex gently, and ease the camera into turns. Keep the horizon level. No forced countdown or crash state.
- **Sound** starts off. When enabled, the page rustles, city noise recedes with altitude and the same little melody follows the plane from a whistle to a soft piano on the desk.
- **On a phone** the sheet turns portrait. One thumb can launch, choose a destination and dock. The note opens below the model so the visitor can read without covering it.
- **With reduced motion or limited graphics** the notebook opens directly. Each project and stamp is reachable by keyboard. The postcard still works without flying.
- **For the first prototype** prove the moment when a visitor’s doodle survives a fold, a flight, a docking stamp and the return home. That is the part worth getting right before building the rest of the city.
