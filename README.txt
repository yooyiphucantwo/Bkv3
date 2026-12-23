SINH NHAT VY — BUILD 3/8
=======================

BUILD 3 adds code-built anime humanoid characters, blended procedural animation, local face-photo storage, floating name tags, a character editor, an animation preview panel and an NPC door-navigation graph.

NEW FILES
---------
js/characters/CharacterRig.js          Jointed humanoid rig, face, hair, clothes, scaling and 12 animation states.
js/characters/CharacterStorage.js      IndexedDB storage for character details and local face-photo blobs.
js/characters/CharacterBillboards.js   Floating name tags and pencil sprites.
js/characters/CharacterNavigation.js   Door-portal graph, route search, movement and look-at smoothing.
js/characters/CharacterUI.js           Character editor and animation debug panel.
js/characters/CharacterSystem.js       Character presets, scene actors, persistence and update registration.

UPDATED FILES
-------------
js/modules/moduleList.js               Loads CharacterSystem after NightSky and HouseWorld.
js/world/HouseWorld.js                 Publishes door states and open() functions as navigation portals.
js/main.js                             Adds the shared updateSystems interface to module context.
js/core/GameLoop.js                    Calls registered character systems once per rendered frame.
index.html                             Updates the build label.
README.txt                             This build note.
STATE-CARD.txt                         Updated project source of truth.

CHARACTERS
----------
- Vy is the first-person player avatar. The jointed body follows the player controller; the head is hidden in first-person to prevent the camera clipping inside it.
- Ansel is preset: Ansel, 170 cm, default hair and outfit. He has no pencil sprite, but can still be selected and edited from the debug panel.
- Vy, Bạn 1 and Bạn 2 can be edited. The guest characters show a floating pencil icon.
- Character height is stored in centimetres and scales the whole rig. Height is editable in the character card but is never printed on the floating name tag.
- The fallback humanoid is built from Three.js geometry with joint groups, toon materials, hair, clothes and facial features. No external model assets are required for this build.

ANIMATIONS
----------
The debug panel is a right-side panel. The selected character moves temporarily in front of the camera so the model and face remain visible while the animation list stays open. Closing the panel restores the character's previous world position.

The debug panel previews:
idle, walk, run, jump, sit, lie, wave, carry, lead by hand, hug, blow candles and harmless punch.
Pose targets ease between states to reduce abrupt joint changes. Punch is a harmless visual gesture; it does not damage characters or objects.

NPC NAVIGATION
--------------
- The Ansel demo NPC starts in bedroom 2.
- Open the "Nhân vật" panel and press "Gọi Ansel tới đây". The panel closes so the route can be watched.
- The graph routes Ansel from bedroom 2 through the bedroom 2 door and living/kitchen passage toward Vy.
- Routes through the bathroom and toilet also use their own door portals. Required doors are opened through HouseWorld's navigation-door API.
- NPC body yaw and head direction are smoothed toward Vy while moving.
- NPC movement uses waypoints and does not create new physics colliders.

FACE PHOTO PRIVACY
------------------
- The photo picker accepts JPG, PNG and WebP up to 8 MB.
- A selected face is cropped locally to a square CanvasTexture for the character face plane.
- The original Blob and character metadata are stored in IndexedDB under database sinhnhatvy.characters.v1, store characters.
- Nothing is sent to a server or written into the public repository.
- Clearing browser site data may delete these locally stored photos and character edits.

MODULE INTERFACE
----------------
- Existing module contract remains install(context) -> optional disposer.
- context.updateSystems is an array of update(delta, active) callbacks.
- HouseWorld exposes context.navigationDoors with id, position, isOpen, open() and close().
- CharacterSystem registers its update callback in updateSystems and removes it on disposal.
- moduleList.js remains the only module list.

UPLOAD FROM ANDROID
-------------------
1. Download and extract sinh-nhat-vy-build-3.zip.
2. Open the same GitHub repository used for BUILD 1 and BUILD 2.
3. Upload the contents of the extracted project folder into the repository root, preserving paths and case.
4. Replace the updated files listed above and add the complete js/characters/ folder.
5. Keep .nojekyll at the repository root. Do not upload the ZIP as the game itself.
6. Keep Pages on Deploy from a branch -> main -> /(root).
7. Reload the Pages site. If old modules remain cached, use Chrome's site reload / clear cached files for that site.

TEST CHECKLIST
--------------
[ ] Main menu displays BUILD 3/8.
[ ] Start the game and look around; see Ansel and the two guest models.
[ ] Confirm each model has hair, face, clothes, articulated arms and legs.
[ ] Confirm name tags float above NPCs and do not display height.
[ ] Aim at a guest pencil icon; the interaction button appears and opens the edit card.
[ ] Change a character name and height; press OK.
[ ] Upload a JPG/PNG/WebP photo; confirm it appears on the face.
[ ] Reload the page and verify character name, height and photo persist locally.
[ ] Open the "Nhân vật" debug panel.
[ ] Select each character and preview all 12 animation states.
[ ] Press "Gọi Ansel tới đây"; verify bedroom 2 and living/kitchen doors open and Ansel approaches Vy.
[ ] Verify the navigation graph can also route from the bathroom through the bathroom and toilet doors.
[ ] Observe Ansel's head and body turning toward Vy.
[ ] Verify the browser Network panel is not required and photos are not uploaded to GitHub.

VALIDATION STATUS
-----------------
- JavaScript syntax: PASS for all project modules.
- Character rig mock test: PASS; all 12 animation states execute and the centimetre-based scale is applied.
- JSON configuration: PASS.
- Relative import targets: PASS.
- Navigation simulation: PASS; bedroom 2 to living route opens bedroom2 and living-kitchen doors. Bathroom to living route opens bathroom and toilet doors. Both simulations stop within 1.45 m of target.
- IndexedDB/photo upload persistence: implementation is present; browser-device persistence has NOT been runtime-verified.
- Archive integrity: checked.
- Three.js WebGL runtime and Android FPS: NOT VERIFIED in this environment. A real Android Chrome test is still required.
- GLB/VRM model loading is not wired in this build; the code-built humanoid is the active fallback.
